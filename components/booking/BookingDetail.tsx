"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { CancelButton } from "@/components/booking/CancelButton";
import { getBooking } from "@/lib/booking/api";
import { euros, longDate, timeOf } from "@/lib/format";
import { site } from "@/lib/site";
import { btnGhost, btnPrimary } from "@/lib/ui";
import type { Booking } from "@/types";

const STATUS: Record<Booking["status"], string> = {
  pending: "Pendiente de confirmar",
  confirmed: "Confirmada",
  completed: "Completada",
  cancelled: "Cancelada",
  no_show: "No presentado",
};

export function BookingDetail() {
  const params = useSearchParams();
  const code = params.get("c");
  const token = params.get("t");
  const [state, setState] = useState<{ loading: boolean; booking: Booking | null }>({ loading: true, booking: null });

  const load = useCallback(() => getBooking({ code, token }).then((booking) => setState({ loading: false, booking })), [code, token]);

  useEffect(() => {
    load();
  }, [load]);

  if (state.loading) return <div className="h-80 animate-pulse rounded bg-surface" aria-busy="true" aria-label="Cargando tu reserva" />;

  const booking = state.booking;
  if (!booking || !token) {
    return (
      <div className="space-y-4">
        <h1 className="text-4xl font-medium tracking-tight">No encontramos esa reserva</h1>
        <p className="text-lg text-muted">Comprueba que has abierto el enlace completo. Si lo necesitas, llámanos al {site.phoneDisplay}.</p>
      </div>
    );
  }

  const cancelled = booking.status === "cancelled";

  return (
    <div className="rise space-y-6">
      <div className="space-y-3">
        {booking.status === "confirmed" || booking.status === "pending" ? (
          <div className="flex justify-center py-2">
            <svg className="tick" width="112" height="112" viewBox="0 0 112 112" role="img" aria-label="Reserva confirmada">
              <circle className="tick-ring" cx="56" cy="56" r="52" />
              <circle className="tick-disc" cx="56" cy="56" r="44" />
              <path className="tick-mark" d="M36 58l14 14 27-30" />
            </svg>
          </div>
        ) : (
          <p className="inline-flex rounded bg-surface px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-muted">{STATUS[booking.status]}</p>
        )}
        <h1 className={`text-4xl font-medium tracking-tight ${cancelled ? "" : "text-center"}`}>
          {cancelled ? "Cita cancelada" : booking.status === "pending" ? `Reserva recibida, ${booking.first_name}` : booking.status === "confirmed" ? "¡Tu reserva está confirmada!" : `Cita de ${booking.first_name}`}
        </h1>
        {!cancelled && <p className="text-center text-lg text-muted">Te esperamos, {booking.first_name}. Puedes verla o cancelarla cuando quieras en «Mis citas» con tu nombre y tu teléfono.</p>}
      </div>

      <dl className="divide-y divide-line rounded border border-line bg-card px-4">
        <Row k="Reserva" v={booking.code} />
        <Row k="Servicio" v={booking.service} />
        <Row k="Fecha" v={longDate(booking.starts_at)} />
        <Row k="Hora" v={timeOf(booking.starts_at)} />
        <Row k="Profesional" v={booking.employee} />
        <Row k="Precio · se paga en el local" v={euros(booking.price_cents)} />
        <Row k="Dónde" v={`${site.street}, Arganda del Rey`} />
      </dl>

      {!cancelled && (
        <div className="flex flex-col gap-3">
          <Link href="/mis-citas" className={btnPrimary}>Ver mis citas</Link>
          <a href={site.maps} target="_blank" rel="noopener noreferrer" className={btnGhost}>Cómo llegar</a>
          {booking.can_cancel ? (
            <CancelButton code={booking.code} token={token} onDone={load} />
          ) : (
            (booking.status === "pending" || booking.status === "confirmed") && (
              <p className="text-sm text-muted">
                Quedan menos de {booking.cancel_limit_hours} h para la cita: para cambiarla o cancelarla, llámanos al{" "}
                <a className="font-semibold text-fg underline underline-offset-4" href={`tel:${site.phoneE164}`}>{site.phoneDisplay}</a>.
              </p>
            )
          )}
        </div>
      )}
      {cancelled && <Link href="/reservar" className={btnGhost}>Reservar otra cita</Link>}
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4 py-3">
      <dt className="text-sm text-muted">{k}</dt>
      <dd className="text-right text-sm font-semibold">{v}</dd>
    </div>
  );
}
