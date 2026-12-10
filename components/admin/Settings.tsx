"use client";

import { useCallback, useEffect, useState } from "react";
import { Push } from "@/components/admin/Push";
import { btnLine, btnMain, btnRed, card, ErrorNote, Field, inputCls } from "@/components/admin/ui";
import { adminError } from "@/lib/admin/types";
import { hhmm, longDate } from "@/lib/format";
import { WEEKDAYS } from "@/lib/site";
import { authClient } from "@/lib/supabase/auth";

type Cfg = { booking_enabled: boolean; auto_confirm: boolean; slot_interval_min: number; min_notice_min: number; max_advance_days: number; cancel_limit_hours: number; reminder_hours_before: number; stamps_per_visit: number; max_no_shows: number };
type Svc = { id: string; name: string; description: string | null; price_cents: number; duration_min: number; active: boolean; sort_order: number };
type Range = { id: string; weekday: number; opens: string; closes: string };
type Block = { id: string; starts_on: string; ends_on: string; reason: string | null };
type Reward = { id: string; name: string; description: string | null; visits_required: number; active: boolean };

const NUMS: [keyof Cfg, string][] = [
  ["slot_interval_min", "Intervalo entre horas (min)"],
  ["min_notice_min", "Antelación mínima (min)"],
  ["max_advance_days", "Reservar hasta (días)"],
  ["cancel_limit_hours", "Cancelar hasta (h antes)"],
  ["reminder_hours_before", "Recordatorio (h antes)"],
  ["stamps_per_visit", "Sellos por visita"],
  ["max_no_shows", "Plantones antes de bloquear (0 = no bloquear)"],
];

export function Settings({ email, onSignOut }: { email: string; onSignOut: () => void }) {
  const db = authClient();
  const [cfg, setCfg] = useState<Cfg | null>(null);
  const [services, setServices] = useState<Svc[]>([]);
  const [hours, setHours] = useState<Range[]>([]);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [block, setBlock] = useState({ from: "", to: "", reason: "" });
  const [reward, setReward] = useState({ name: "", visits: "10" });
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [c, s, h, b, r] = await Promise.all([
      db.from("business_settings").select("*").eq("id", 1).single(),
      db.from("services").select("id, name, description, price_cents, duration_min, active, sort_order").order("sort_order"),
      db.from("business_hours").select("id, weekday, opens, closes").order("weekday").order("opens"),
      db.from("blocked_dates").select("id, starts_on, ends_on, reason").order("starts_on"),
      db.from("rewards").select("id, name, description, visits_required, active").order("visits_required"),
    ]);
    setCfg(c.data);
    setServices(s.data ?? []);
    setHours(h.data ?? []);
    setBlocks(b.data ?? []);
    setRewards(r.data ?? []);
  }, [db]);

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);

  async function run(label: string, fn: () => PromiseLike<{ error: { message: string } | null }>) {
    setError(null);
    setOk(null);
    const { error } = await fn();
    if (error) setError(adminError(error.message));
    else {
      setOk(label);
      load();
    }
  }

  if (!cfg) return <div className="h-60 animate-pulse rounded bg-surface" aria-busy="true" aria-label="Cargando ajustes" />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Ajustes</h1>
      <div aria-live="polite" className="space-y-2">
        {ok && <p className="rounded bg-soft px-3 py-2 text-sm font-medium text-accent">{ok}</p>}
        <ErrorNote>{error}</ErrorNote>
      </div>

      <Push />

      <section className={`${card} space-y-3 p-3`}>
        <h2 className="text-lg font-semibold">Reservas online</h2>
        <label className="flex items-center justify-between gap-3">
          <span className="text-sm">Aceptar reservas desde la web</span>
          <input type="checkbox" className="size-6 accent-accent" checked={cfg.booking_enabled} onChange={(e) => setCfg({ ...cfg, booking_enabled: e.target.checked })} />
        </label>
        <label className="flex items-center justify-between gap-3">
          <span className="text-sm">Confirmar automáticamente</span>
          <input type="checkbox" className="size-6 accent-accent" checked={cfg.auto_confirm} onChange={(e) => setCfg({ ...cfg, auto_confirm: e.target.checked })} />
        </label>
        <div className="grid grid-cols-2 gap-2">
          {NUMS.map(([k, label]) => (
            <Field key={k} label={label}>
              <input type="number" min={0} className={inputCls} value={cfg[k] as number} onChange={(e) => setCfg({ ...cfg, [k]: Number(e.target.value) })} />
            </Field>
          ))}
        </div>
        <button type="button" className={`${btnMain} w-full`} onClick={() => run("Ajustes de reservas guardados.", () => db.from("business_settings").update(cfg).eq("id", 1))}>Guardar ajustes</button>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Servicios, precios y duración</h2>
        {services.map((s, i) => (
          <div key={s.id} className={`${card} space-y-2 p-3`}>
            <Field label="Nombre"><input className={inputCls} value={s.name} onChange={(e) => setServices(services.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} /></Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Precio (€)">
                <input type="number" min={0} step="0.5" className={inputCls} value={s.price_cents / 100} onChange={(e) => setServices(services.map((x, j) => (j === i ? { ...x, price_cents: Math.round(Number(e.target.value) * 100) } : x)))} />
              </Field>
              <Field label="Duración (min)">
                <input type="number" min={5} step={5} className={inputCls} value={s.duration_min} onChange={(e) => setServices(services.map((x, j) => (j === i ? { ...x, duration_min: Number(e.target.value) } : x)))} />
              </Field>
            </div>
            <div className="flex items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="size-5 accent-accent" checked={s.active} onChange={(e) => setServices(services.map((x, j) => (j === i ? { ...x, active: e.target.checked } : x)))} />
                Visible para reservar
              </label>
              <button type="button" className={btnLine} onClick={() => run(`«${s.name}» guardado.`, () => db.from("services").update({ name: s.name.trim(), price_cents: s.price_cents, duration_min: s.duration_min, active: s.active }).eq("id", s.id))}>Guardar</button>
            </div>
          </div>
        ))}
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Horario</h2>
        {WEEKDAYS.map((name, d) => (
          <div key={name} className={`${card} space-y-2 p-3`}>
            <div className="flex items-center justify-between">
              <p className="font-semibold">{name}</p>
              <button type="button" className="min-h-11 text-sm font-semibold text-accent underline underline-offset-4" onClick={() => run(`Tramo añadido el ${name.toLowerCase()}.`, () => db.from("business_hours").insert({ weekday: d + 1, opens: "10:00", closes: "14:00" }))}>+ Tramo</button>
            </div>
            {hours.filter((h) => h.weekday === d + 1).length === 0 && <p className="text-sm text-muted">Cerrado</p>}
            {hours.map((h, i) =>
              h.weekday !== d + 1 ? null : (
                <div key={h.id} className="flex items-center gap-2">
                  <input type="time" aria-label={`${name}, abre`} className={inputCls} value={hhmm(h.opens)} onChange={(e) => setHours(hours.map((x, j) => (j === i ? { ...x, opens: e.target.value } : x)))} />
                  <input type="time" aria-label={`${name}, cierra`} className={inputCls} value={hhmm(h.closes)} onChange={(e) => setHours(hours.map((x, j) => (j === i ? { ...x, closes: e.target.value } : x)))} />
                  <button type="button" className={btnLine} onClick={() => run("Horario guardado.", () => db.from("business_hours").update({ opens: h.opens, closes: h.closes }).eq("id", h.id))}>OK</button>
                  <button type="button" className={btnRed} aria-label={`Quitar tramo del ${name.toLowerCase()}`} onClick={() => run("Tramo quitado.", () => db.from("business_hours").delete().eq("id", h.id))}>×</button>
                </div>
              ),
            )}
          </div>
        ))}
      </section>

      <section className={`${card} space-y-3 p-3`}>
        <h2 className="text-lg font-semibold">Días cerrados y vacaciones</h2>
        {blocks.length === 0 && <p className="text-sm text-muted">No hay días bloqueados.</p>}
        {blocks.map((b) => (
          <div key={b.id} className="flex items-center justify-between gap-2 text-sm">
            <span>{longDate(`${b.starts_on}T12:00:00Z`)}{b.ends_on !== b.starts_on ? ` → ${longDate(`${b.ends_on}T12:00:00Z`)}` : ""}{b.reason ? ` · ${b.reason}` : ""}</span>
            <button type="button" className={btnRed} onClick={() => run("Bloqueo quitado.", () => db.from("blocked_dates").delete().eq("id", b.id))}>Quitar</button>
          </div>
        ))}
        <div className="grid grid-cols-2 gap-2">
          <Field label="Desde"><input type="date" className={inputCls} value={block.from} onChange={(e) => setBlock({ ...block, from: e.target.value, to: block.to || e.target.value })} /></Field>
          <Field label="Hasta"><input type="date" className={inputCls} value={block.to} onChange={(e) => setBlock({ ...block, to: e.target.value })} /></Field>
        </div>
        <Field label="Motivo (opcional)"><input className={inputCls} value={block.reason} onChange={(e) => setBlock({ ...block, reason: e.target.value })} /></Field>
        <button
          type="button"
          disabled={!block.from || !block.to || block.to < block.from}
          className={`${btnMain} w-full`}
          onClick={() => run("Días bloqueados.", () => db.from("blocked_dates").insert({ starts_on: block.from, ends_on: block.to, reason: block.reason.trim() || null }).then((r) => (r.error || setBlock({ from: "", to: "", reason: "" }), r)))}
        >
          Bloquear días
        </button>
      </section>

      <section className={`${card} space-y-3 p-3`}>
        <h2 className="text-lg font-semibold">Fidelización</h2>
        <p className="text-sm text-muted">Cada cita completada suma sellos. Una recompensa solo se ofrece al cliente cuando la activas.</p>
        {rewards.map((r) => (
          <div key={r.id} className="flex items-center justify-between gap-2 text-sm">
            <span><span className="font-semibold">{r.name}</span> · {r.visits_required} sellos</span>
            <span className="flex gap-2">
              <button type="button" className={btnLine} onClick={() => run(r.active ? "Recompensa desactivada." : "Recompensa activada.", () => db.from("rewards").update({ active: !r.active }).eq("id", r.id))}>{r.active ? "Desactivar" : "Activar"}</button>
              <button type="button" className={btnRed} aria-label={`Borrar ${r.name}`} onClick={() => run("Recompensa borrada.", () => db.from("rewards").delete().eq("id", r.id))}>×</button>
            </span>
          </div>
        ))}
        <div className="grid grid-cols-[1fr_6rem] gap-2">
          <Field label="Recompensa"><input placeholder="Corte gratis" className={inputCls} value={reward.name} onChange={(e) => setReward({ ...reward, name: e.target.value })} /></Field>
          <Field label="Sellos"><input type="number" min={1} className={inputCls} value={reward.visits} onChange={(e) => setReward({ ...reward, visits: e.target.value })} /></Field>
        </div>
        <button type="button" disabled={!reward.name.trim() || Number(reward.visits) < 1} className={`${btnMain} w-full`} onClick={() => run("Recompensa creada (desactivada).", () => db.from("rewards").insert({ name: reward.name.trim(), visits_required: Number(reward.visits) }))}>Crear recompensa</button>
      </section>

      <section className={`${card} space-y-3 p-3`}>
        <h2 className="text-lg font-semibold">Sesión</h2>
        <p className="text-sm text-muted">{email}</p>
        <button type="button" className={`${btnLine} w-full`} onClick={onSignOut}>Cerrar sesión</button>
      </section>
    </div>
  );
}
