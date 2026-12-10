"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { DayAndTime } from "@/components/booking/Wizard";
import { useI18n } from "@/components/i18n/I18n";
import { useCatalog } from "@/hooks/useCatalog";
import { type Account as Acc, cancelMyBooking, customerLogin, getMyAccount, getSlots, rescheduleMyBooking } from "@/lib/booking/api";
import { euros, longDate, shortDate, timeOf, todayInMadrid } from "@/lib/format";
import type { Key } from "@/lib/i18n/dict";
import { svcName } from "@/lib/i18n/svc";
import { site } from "@/lib/site";
import { btnGhost, btnPrimary } from "@/lib/ui";

const KEY = "zk-cliente";
const input = "min-h-12 w-full rounded border border-line bg-card px-3.5 text-base text-fg";

function stored() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function Account() {
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const [acc, setAcc] = useState<Acc | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState<string | null>(null);
  const [moving, setMoving] = useState<string | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [slots, setSlots] = useState<string[] | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [notice, setNotice] = useState(false);
  const { t } = useI18n();
  const cat = useCatalog();
  const catalog = cat.status === "ready" ? cat.catalog : null;
  const svc = (id: string, fallback: string) => {
    const s = catalog?.services.find((x) => x.id === id);
    return s ? svcName(t, s) : fallback;
  };

  async function pickDay(d: string, serviceId: string, employeeId: string) {
    setDay(d);
    setSlot(null);
    setSlots(null);
    setLoadingSlots(true);
    const res = await getSlots({ serviceId, employeeId, day: d });
    setLoadingSlots(false);
    setSlots(res.ok ? res.data : []);
  }

  function stopMoving() {
    setMoving(null);
    setDay(null);
    setSlots(null);
    setSlot(null);
  }

  const load = useCallback(async (t: string) => {
    const a = await getMyAccount(t);
    if (!a) {
      try {
        localStorage.removeItem(KEY);
      } catch {}
      setToken(null);
    } else setAcc(a);
  }, []);

  useEffect(() => {
    const t = stored();
    Promise.resolve().then(() => {
      setToken(t);
      if (t) load(t);
    });
  }, [load]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await customerLogin(name, phone);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    try {
      localStorage.setItem(KEY, res.data);
    } catch {}
    setToken(res.data);
    load(res.data);
  }

  function logout() {
    try {
      localStorage.removeItem(KEY);
    } catch {}
    setToken(null);
    setAcc(null);
  }

  if (token === undefined || (token && !acc)) return <div className="h-80 animate-pulse rounded bg-surface" aria-busy="true" aria-label="…" />;

  if (!token || !acc) {
    return (
      <div className="rise space-y-6">
        <div className="space-y-2">
          <h1 className="text-4xl font-medium tracking-tight">{t("acc.title")}</h1>
          <p className="text-lg text-muted">{t("acc.lead")}</p>
        </div>
        <form onSubmit={login} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold">{t("book.name")}</span>
            <input className={input} autoComplete="given-name" required value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold">{t("book.phone")}</span>
            <input className={input} type="tel" inputMode="tel" autoComplete="tel" required placeholder="600 123 456" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </label>
          {error && <p role="alert" className="rounded border border-danger/40 bg-danger/5 px-4 py-3 text-sm font-medium text-danger">{t(error as Key)}</p>}
          <button type="submit" disabled={busy} className={`${btnPrimary} w-full`}>{busy ? t("acc.checking") : t("acc.enter")}</button>
        </form>
        <p className="text-sm text-muted">
          {t("acc.never")} <Link href="/reservar" className="font-semibold text-fg underline underline-offset-4">{t("acc.first")}</Link>.
        </p>
      </div>
    );
  }

  const now = new Date().toISOString();
  const upcoming = acc.appointments.filter((a) => a.starts_at > now && (a.status === "pending" || a.status === "confirmed")).reverse();
  const past = acc.appointments.filter((a) => !upcoming.includes(a));
  const done = acc.appointments.filter((a) => a.status === "completed");
  const goal = acc.rewards.find((r) => r.visits_required > acc.stamps) ?? acc.rewards[acc.rewards.length - 1];
  const active = acc.rewards.length > 0;
  const ready = acc.rewards.filter((r) => acc.stamps >= r.visits_required);
  const cells = goal ? goal.visits_required : 10;
  const next = upcoming[0];

  return (
    <div className="rise space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-4xl font-medium tracking-tight">{t("acc.hello", { name: acc.first_name })}</h1>
          {acc.member_since && <p className="mt-1 text-muted">{t("acc.since", { date: shortDate(acc.member_since) })}</p>}
        </div>
        <button type="button" onClick={logout} className="min-h-11 text-sm font-semibold underline underline-offset-4">{t("acc.logout")}</button>
      </div>

      <section aria-label={t("acc.card")} className={`relative overflow-hidden rounded-2xl p-5 shadow-xl shadow-ink/20 ${active ? "bg-accent text-on-accent" : "bg-ink text-white"}`}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm opacity-80">{t("acc.card")}</p>
            <p className="text-2xl font-semibold">{acc.first_name} {acc.last_name ?? ""}</p>
          </div>
          <span className={`flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold ${active ? "bg-white text-accent" : "bg-white/15 text-white"}`}>
            <span className={`size-2 rounded-full ${active ? "live-dot bg-ok" : "bg-white/60"}`} />
            {active ? t("acc.active") : t("acc.inactive")}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-5 gap-2" role="img" aria-label={`${Math.min(acc.stamps, cells)} / ${cells}`}>
          {Array.from({ length: cells }, (_, i) => (
            <span key={i} className={`flex aspect-square items-center justify-center rounded-full border-2 text-sm font-bold ${i < acc.stamps ? "border-white bg-white text-accent" : "border-white/40 text-white/50"} ${!active ? "opacity-50" : ""}`}>
              {i < acc.stamps ? (
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              ) : (
                i + 1
              )}
            </span>
          ))}
        </div>

        <div className="mt-5 space-y-1 text-sm">
          {!active && <p>{t("acc.inactive_d", { n: acc.total_visits })}</p>}
          {active && ready.length > 0 && <p className="text-base font-semibold">{t("acc.prize", { name: ready[ready.length - 1].name })}</p>}
          {active && goal && acc.stamps < goal.visits_required && (
            <p>{t("acc.left", { n: goal.visits_required - acc.stamps, name: goal.name })}</p>
          )}
          {active && <p className="opacity-80">{t("acc.per_visit", { n: acc.stamps_per_visit ?? 1 })}</p>}
        </div>
      </section>

      <div className="grid grid-cols-3 gap-2">
        <Stat k={t("acc.visits")} v={String(acc.total_visits || done.length)} />
        <Stat k={t("acc.stamps")} v={String(acc.stamps)} />
        <Stat k={t("acc.pending")} v={String(upcoming.length)} />
      </div>

      {acc.blocked && (
        <section role="alert" className="space-y-3 rounded-2xl border border-danger/50 bg-danger/5 p-5">
          <p className="font-medium text-danger">{t("acc.blocked")}</p>
          <a href={`tel:${site.phoneE164}`} className={`${btnPrimary} w-full`}>{t("cta.call")} <span dir="ltr" className="ms-2">{site.phoneDisplay}</span></a>
        </section>
      )}

      {next && (
        <section className="space-y-1 rounded-2xl border border-accent bg-soft p-5">
          <p className="text-sm font-semibold text-accent">{t("acc.next")}</p>
          <p className="text-2xl font-semibold">{longDate(next.starts_at)}</p>
          <p className="text-lg">{timeOf(next.starts_at)} · {svc(next.service_id, next.service)} · {euros(next.price_cents)}</p>
          <a href={site.maps} target="_blank" rel="noopener noreferrer" className="inline-block pt-2 text-sm font-semibold underline underline-offset-4">{t("cta.directions")}</a>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">{t("acc.upcoming")}</h2>
        {upcoming.length === 0 && (
          <div className="space-y-4 rounded border border-dashed border-line p-6 text-center">
            <p className="text-muted">{t("acc.none")}</p>
            {!acc.blocked && <Link href="/reservar" className={btnPrimary}>{t("cta.book")}</Link>}
          </div>
        )}
        {upcoming.map((a) => (
          <div key={a.code} className="space-y-3 rounded border border-line bg-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-lg font-semibold">{longDate(a.starts_at)} · {timeOf(a.starts_at)}</p>
                <p className="text-sm text-muted">{svc(a.service_id, a.service)} · {euros(a.price_cents)} · {t("book.with", { name: a.employee })}</p>
              </div>
              <span className="rounded bg-soft px-2 py-1 text-xs font-semibold text-accent">{t(`st.${a.status}` as Key)}</span>
            </div>
            {a.can_cancel ? (
              asking === a.code ? (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    className="min-h-12 rounded-full bg-danger px-4 text-sm font-semibold text-bg disabled:opacity-50"
                    onClick={async () => {
                      setBusy(true);
                      const res = await cancelMyBooking(token, a.code);
                      setBusy(false);
                      setAsking(null);
                      if (!res.ok) setError(res.error);
                      load(token);
                    }}
                  >
                    {t("cancel.yes")}
                  </button>
                  <button type="button" className="min-h-12 rounded-full border border-fg px-4 text-sm font-semibold" onClick={() => setAsking(null)}>{t("cancel.no")}</button>
                </div>
              ) : moving === a.code && catalog ? (
                <div className="space-y-4 border-t border-line pt-4">
                  <DayAndTime hours={catalog.hours} maxDays={catalog.config.max_advance_days} day={day} slots={slots} slot={slot} loading={loadingSlots} onDay={(d) => pickDay(d, a.service_id, a.employee_id)} onSlot={setSlot} />
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={busy || !slot}
                      className="min-h-12 rounded-full bg-accent px-4 text-sm font-semibold text-on-accent disabled:opacity-40"
                      onClick={async () => {
                        if (!slot) return;
                        setBusy(true);
                        setError(null);
                        const res = await rescheduleMyBooking(token, a.code, slot);
                        setBusy(false);
                        if (!res.ok) {
                          setError(res.error);
                          if (day) pickDay(day, a.service_id, a.employee_id);
                          return;
                        }
                        stopMoving();
                        setNotice(true);
                        load(token);
                      }}
                    >
                      {busy ? t("acc.change_busy") : t("acc.change_save")}
                    </button>
                    <button type="button" className="min-h-12 rounded-full border border-fg px-4 text-sm font-semibold" onClick={stopMoving}>{t("acc.change_cancel")}</button>
                  </div>
                </div>
              ) : (
                <div className="grid gap-2">
                  <button
                    type="button"
                    disabled={!catalog}
                    className="min-h-12 w-full rounded-full bg-fg px-4 text-sm font-semibold text-bg disabled:opacity-40"
                    onClick={() => {
                      setError(null);
                      setNotice(false);
                      setAsking(null);
                      setMoving(a.code);
                      pickDay(todayInMadrid(new Date(a.starts_at)), a.service_id, a.employee_id);
                    }}
                  >
                    {t("acc.change")}
                  </button>
                  <button type="button" className="min-h-12 w-full rounded-full border border-danger px-4 text-sm font-semibold text-danger" onClick={() => setAsking(a.code)}>{t("cancel.btn")}</button>
                </div>
              )
            ) : (
              <p className="text-sm text-muted">{t("acc.late", { h: acc.cancel_limit_hours })}</p>
            )}
          </div>
        ))}
        {error && <p role="alert" className="text-sm font-medium text-danger">{t(error as Key)}</p>}
        {notice && <p role="status" className="rounded border border-ok/50 bg-ok/10 px-4 py-3 text-sm font-semibold">{t("acc.changed")}</p>}
        {upcoming.length > 0 && !acc.blocked && <Link href="/reservar" className={`${btnGhost} w-full`}>{t("done.again")}</Link>}
      </section>

      {past.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">{t("acc.history")}</h2>
          <ul className="divide-y divide-line border-y border-line">
            {past.map((a) => (
              <li key={a.code} className="flex items-center justify-between gap-3 py-3 text-sm">
                <span>
                  <span className="block font-semibold">{longDate(a.starts_at)}</span>
                  <span className="text-muted">{svc(a.service_id, a.service)} · {euros(a.price_cents)}</span>
                </span>
                <span className="text-muted">{t(`st.${a.status}` as Key)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">{t("acc.data")}</h2>
        <dl className="divide-y divide-line rounded-xl border border-line bg-card px-4">
          <div className="flex justify-between gap-4 py-3"><dt className="text-sm text-muted">{t("book.name")}</dt><dd className="text-sm font-semibold">{acc.first_name} {acc.last_name ?? ""}</dd></div>
          <div className="flex justify-between gap-4 py-3"><dt className="text-sm text-muted">{t("book.phone")}</dt><dd className="text-sm font-semibold" dir="ltr">{acc.phone}</dd></div>
        </dl>
        <p className="text-sm text-muted">
          {t("acc.wrong")} <a href={site.whatsapp} target="_blank" rel="noopener noreferrer" className="font-semibold text-fg underline underline-offset-4">{t("acc.wrong_wa")}</a> {t("acc.wrong_end")}
        </p>
      </section>
    </div>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-xl border border-line bg-card p-3">
      <p className="text-xs text-muted">{k}</p>
      <p className="text-2xl font-semibold">{v}</p>
    </div>
  );
}
