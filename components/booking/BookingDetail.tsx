"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { CancelButton } from "@/components/booking/CancelButton";
import { useI18n } from "@/components/i18n/I18n";
import { getBooking } from "@/lib/booking/api";
import type { Key } from "@/lib/i18n/dict";
import { euros, longDate, timeOf } from "@/lib/format";
import { site } from "@/lib/site";
import { btnGhost, btnPrimary } from "@/lib/ui";
import type { Booking } from "@/types";


export function BookingDetail() {
  const params = useSearchParams();
  const { t } = useI18n();
  const code = params.get("c");
  const token = params.get("t");
  const [state, setState] = useState<{ loading: boolean; booking: Booking | null }>({ loading: true, booking: null });

  const load = useCallback(() => getBooking({ code, token }).then((booking) => setState({ loading: false, booking })), [code, token]);

  useEffect(() => {
    load();
  }, [load]);

  if (state.loading) return <div className="h-80 animate-pulse rounded bg-surface" aria-busy="true" aria-label="…" />;

  const booking = state.booking;
  if (!booking || !token) {
    return (
      <div className="space-y-4">
        <h1 className="text-4xl font-medium tracking-tight">{t("done.notfound")}</h1>
        <p className="text-lg text-muted">{t("done.notfound_d", { phone: site.phoneDisplay })}</p>
      </div>
    );
  }

  const cancelled = booking.status === "cancelled";

  return (
    <div className="rise space-y-6">
      <div className="space-y-3">
        {booking.status === "confirmed" || booking.status === "pending" ? (
          <div className="flex justify-center py-2">
            <svg className="tick" width="112" height="112" viewBox="0 0 112 112" role="img" aria-label={t("done.confirmed")}>
              <circle className="tick-ring" cx="56" cy="56" r="52" />
              <circle className="tick-disc" cx="56" cy="56" r="44" />
              <path className="tick-mark" d="M36 58l14 14 27-30" />
            </svg>
          </div>
        ) : (
          <p className="inline-flex rounded bg-surface px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-muted">{t(`st.${booking.status}` as Key)}</p>
        )}
        <h1 className={`text-4xl font-medium tracking-tight ${cancelled ? "" : "text-center"}`}>
          {cancelled ? t("done.cancelled") : booking.status === "pending" ? t("done.pending", { name: booking.first_name }) : booking.status === "confirmed" ? t("done.confirmed") : t(`st.${booking.status}` as Key)}
        </h1>
        {!cancelled && <p className="text-center text-lg text-muted">{t("done.lead", { name: booking.first_name })}</p>}
      </div>

      <dl className="divide-y divide-line rounded border border-line bg-card px-4">
        <Row k={t("book.r_code")} v={booking.code} />
        <Row k={t("book.r_service")} v={booking.service} />
        <Row k={t("book.r_date")} v={longDate(booking.starts_at)} />
        <Row k={t("book.r_time")} v={timeOf(booking.starts_at)} />
        <Row k={t("book.r_pro")} v={booking.employee} />
        <Row k={t("book.r_price")} v={euros(booking.price_cents)} />
        <Row k={t("book.r_where")} v={`${site.street}, Arganda del Rey`} />
      </dl>

      {!cancelled && (
        <div className="flex flex-col gap-3">
          <Link href="/mis-citas" className={btnPrimary}>{t("cta.my_bookings")}</Link>
          <a href={site.maps} target="_blank" rel="noopener noreferrer" className={btnGhost}>{t("cta.directions")}</a>
          {booking.can_cancel ? (
            <CancelButton code={booking.code} token={token} onDone={load} />
          ) : (
            (booking.status === "pending" || booking.status === "confirmed") && (
              <p className="text-sm text-muted">
                {t("done.late", { h: booking.cancel_limit_hours })}{" "}
                <a className="font-semibold text-fg underline underline-offset-4" href={`tel:${site.phoneE164}`}>{site.phoneDisplay}</a>.
              </p>
            )
          )}
        </div>
      )}
      {cancelled && <Link href="/reservar" className={btnGhost}>{t("done.again")}</Link>}
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4 py-3">
      <dt className="text-sm text-muted">{k}</dt>
      <dd className="text-end text-sm font-semibold">{v}</dd>
    </div>
  );
}
