"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { type Account as Acc, cancelMyBooking, customerLogin, getMyAccount } from "@/lib/booking/api";
import { euros, longDate, timeOf } from "@/lib/format";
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
  const goal = acc.rewards[0];

  return (
    <div className="rise space-y-8">
      <div className="flex items-start justify-between gap-4">
        <h1 className="text-4xl font-medium tracking-tight">Hola, {acc.first_name}</h1>
        <button type="button" onClick={logout} className="min-h-11 text-sm font-semibold underline underline-offset-4">Salir</button>
      </div>

      {goal && (
        <section className="space-y-3 rounded bg-accent p-5 text-on-accent">
          <p className="text-xs font-medium uppercase tracking-[0.18em] opacity-80">Tarjeta de fidelidad</p>
          <p className="text-xl font-semibold">{goal.name}</p>
          <div className="flex flex-wrap gap-1.5" role="img" aria-label={`${Math.min(acc.stamps, goal.visits_required)} de ${goal.visits_required} sellos`}>
            {Array.from({ length: goal.visits_required }, (_, i) => (
              <span key={i} className={`size-6 rounded-full border border-on-accent ${i < acc.stamps ? "bg-on-accent" : ""}`} />
            ))}
          </div>
          <p className="text-sm opacity-90">{acc.stamps >= goal.visits_required ? "¡Ya lo tienes! Pídelo en tu próxima visita." : `Te faltan ${goal.visits_required - acc.stamps} visitas.`}</p>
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
    </div>
  );
}
