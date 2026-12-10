"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { type Account as Acc, cancelMyBooking, customerLogin, getMyAccount } from "@/lib/booking/api";
import { euros, longDate, timeOf } from "@/lib/format";
import { site } from "@/lib/site";
import { btnGhost, btnPrimary } from "@/lib/ui";

const KEY = "zk-cliente";
const STATUS = { pending: "Pendiente", confirmed: "Confirmada", completed: "Completada", cancelled: "Cancelada", no_show: "No presentado" } as const;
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

  if (token === undefined || (token && !acc)) return <div className="h-80 animate-pulse rounded bg-surface" aria-busy="true" aria-label="Cargando" />;

  if (!token || !acc) {
    return (
      <div className="rise space-y-6">
        <div className="space-y-2">
          <h1 className="text-4xl font-medium tracking-tight">Mis citas</h1>
          <p className="text-lg text-muted">Entra con el mismo nombre y teléfono que usaste al reservar.</p>
        </div>
        <form onSubmit={login} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold">Nombre</span>
            <input className={input} autoComplete="given-name" required value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold">Teléfono</span>
            <input className={input} type="tel" inputMode="tel" autoComplete="tel" required placeholder="600 123 456" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </label>
          {error && <p role="alert" className="rounded border border-danger/40 bg-danger/5 px-4 py-3 text-sm font-medium text-danger">{error}</p>}
          <button type="submit" disabled={busy} className={`${btnPrimary} w-full`}>{busy ? "Comprobando…" : "Entrar"}</button>
        </form>
        <p className="text-sm text-muted">
          ¿Aún no has reservado nunca? <Link href="/reservar" className="font-semibold text-fg underline underline-offset-4">Reserva tu primera cita</Link>.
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
  const slots = goal ? goal.visits_required : 10;
  const next = upcoming[0];

  return (
    <div className="rise space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-4xl font-medium tracking-tight">Hola, {acc.first_name}</h1>
          {acc.member_since && <p className="mt-1 text-muted">Cliente desde {longDate(acc.member_since).split(", ")[1] ?? longDate(acc.member_since)}</p>}
        </div>
        <button type="button" onClick={logout} className="min-h-11 text-sm font-semibold underline underline-offset-4">Salir</button>
      </div>

      <section aria-label="Tarjeta de fidelidad" className={`relative overflow-hidden rounded-2xl p-5 shadow-xl shadow-ink/20 ${active ? "bg-accent text-on-accent" : "bg-ink text-white"}`}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm opacity-80">Tarjeta de fidelidad</p>
            <p className="text-2xl font-semibold">{acc.first_name} {acc.last_name ?? ""}</p>
          </div>
          <span className={`flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold ${active ? "bg-white text-accent" : "bg-white/15 text-white"}`}>
            <span className={`size-2 rounded-full ${active ? "live-dot bg-ok" : "bg-white/60"}`} />
            {active ? "Activa" : "Aún no activada"}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-5 gap-2" role="img" aria-label={`${Math.min(acc.stamps, slots)} de ${slots} sellos`}>
          {Array.from({ length: slots }, (_, i) => (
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
          {!active && <p>La peluquería todavía no ha activado las recompensas. Tus visitas ya se van guardando: llevas {acc.total_visits}.</p>}
          {active && ready.length > 0 && <p className="text-base font-semibold">¡Tienes premio! {ready[ready.length - 1].name}. Pídelo en tu próxima visita.</p>}
          {active && goal && acc.stamps < goal.visits_required && (
            <p>
              Te faltan <span className="font-bold">{goal.visits_required - acc.stamps}</span> {goal.visits_required - acc.stamps === 1 ? "visita" : "visitas"} para: <span className="font-semibold">{goal.name}</span>.
            </p>
          )}
          {active && <p className="opacity-80">Cada visita completada suma {acc.stamps_per_visit ?? 1} {(acc.stamps_per_visit ?? 1) === 1 ? "sello" : "sellos"}.</p>}
        </div>
      </section>

      <div className="grid grid-cols-3 gap-2">
        <Stat k="Visitas" v={String(acc.total_visits || done.length)} />
        <Stat k="Sellos" v={String(acc.stamps)} />
        <Stat k="Citas pendientes" v={String(upcoming.length)} />
      </div>

      {next && (
        <section className="space-y-1 rounded-2xl border border-accent bg-soft p-5">
          <p className="text-sm font-semibold text-accent">Tu próxima cita</p>
          <p className="text-2xl font-semibold">{longDate(next.starts_at)}</p>
          <p className="text-lg">{timeOf(next.starts_at)} · {next.service} · {euros(next.price_cents)}</p>
          <a href={site.maps} target="_blank" rel="noopener noreferrer" className="inline-block pt-2 text-sm font-semibold underline underline-offset-4">Cómo llegar</a>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Próximas citas</h2>
        {upcoming.length === 0 && (
          <div className="space-y-4 rounded border border-dashed border-line p-6 text-center">
            <p className="text-muted">No tienes ninguna cita pendiente.</p>
            <Link href="/reservar" className={btnPrimary}>Reservar cita</Link>
          </div>
        )}
        {upcoming.map((a) => (
          <div key={a.code} className="space-y-3 rounded border border-line bg-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-lg font-semibold">{longDate(a.starts_at)} · {timeOf(a.starts_at)}</p>
                <p className="text-sm text-muted">{a.service} · {euros(a.price_cents)} · con {a.employee}</p>
              </div>
              <span className="rounded bg-soft px-2 py-1 text-xs font-semibold text-accent">{STATUS[a.status]}</span>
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
                    Sí, cancelar
                  </button>
                  <button type="button" className="min-h-12 rounded-full border border-fg px-4 text-sm font-semibold" onClick={() => setAsking(null)}>No</button>
                </div>
              ) : (
                <button type="button" className="min-h-12 w-full rounded-full border border-danger px-4 text-sm font-semibold text-danger" onClick={() => setAsking(a.code)}>Cancelar cita</button>
              )
            ) : (
              <p className="text-sm text-muted">Quedan menos de {acc.cancel_limit_hours} h: para cancelarla, llama al local.</p>
            )}
          </div>
        ))}
        {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
        {upcoming.length > 0 && <Link href="/reservar" className={`${btnGhost} w-full`}>Reservar otra cita</Link>}
      </section>

      {past.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Historial</h2>
          <ul className="divide-y divide-line border-y border-line">
            {past.map((a) => (
              <li key={a.code} className="flex items-center justify-between gap-3 py-3 text-sm">
                <span>
                  <span className="block font-semibold">{longDate(a.starts_at)}</span>
                  <span className="text-muted">{a.service} · {euros(a.price_cents)}</span>
                </span>
                <span className="text-muted">{STATUS[a.status]}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Mis datos</h2>
        <dl className="divide-y divide-line rounded-xl border border-line bg-card px-4">
          <div className="flex justify-between gap-4 py-3"><dt className="text-sm text-muted">Nombre</dt><dd className="text-sm font-semibold">{acc.first_name} {acc.last_name ?? ""}</dd></div>
          <div className="flex justify-between gap-4 py-3"><dt className="text-sm text-muted">Teléfono</dt><dd className="text-sm font-semibold">{acc.phone}</dd></div>
        </dl>
        <p className="text-sm text-muted">
          ¿Algún dato está mal? <a href={site.whatsapp} target="_blank" rel="noopener noreferrer" className="font-semibold text-fg underline underline-offset-4">Escríbenos por WhatsApp</a> y lo cambiamos.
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
