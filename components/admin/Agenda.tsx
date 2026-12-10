"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { btnLine, btnMain, btnRed, card, Empty, ErrorNote, Field, inputCls, Sheet } from "@/components/admin/ui";
import { dayOf, madridToIso, mondayOf } from "@/lib/admin/time";
import { adminError, APPT_SELECT, type Appt, fullName, type Status, STATUS_CLASS, STATUS_LABEL } from "@/lib/admin/types";
import { addDays, dayParts, euros, longDate, timeOf, todayInMadrid } from "@/lib/format";
import { site } from "@/lib/site";
import { authClient } from "@/lib/supabase/auth";

type Svc = { id: string; name: string; price_cents: number; duration_min: number; active: boolean };

export function Agenda({ onCustomer }: { onCustomer: (id: string) => void }) {
  const db = authClient();
  const [day, setDay] = useState(() => todayInMadrid());
  const [appts, setAppts] = useState<Appt[] | null>(null);
  const [services, setServices] = useState<Svc[]>([]);
  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [open, setOpen] = useState<Appt | null>(null);
  const [creating, setCreating] = useState(false);
  const week = useMemo(() => mondayOf(day), [day]);

  const load = useCallback(async () => {
    const { data } = await db.from("appointments").select(APPT_SELECT).gte("starts_at", madridToIso(week)).lt("starts_at", madridToIso(addDays(week, 7))).order("starts_at");
    setAppts((data as unknown as Appt[]) ?? []);
  }, [db, week]);

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);

  useEffect(() => {
    db.from("services").select("id, name, price_cents, duration_min, active").order("sort_order").then(({ data }) => setServices(data ?? []));
    db.from("employees").select("id").order("sort_order").limit(1).then(({ data }) => setEmployeeId(data?.[0]?.id ?? null));
  }, [db]);

  const today = (appts ?? []).filter((a) => dayOf(a.starts_at) === day);
  const live = today.filter((a) => a.status !== "cancelled");
  const done = today.filter((a) => a.status === "completed");
  const pending = today.filter((a) => a.status === "pending" || a.status === "confirmed");
  const title = dayParts(day).long;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold tracking-tight first-letter:uppercase">{title}</h1>
        <button type="button" className={btnMain} onClick={() => setCreating(true)}>+ Cita</button>
      </div>

      <div className="flex items-center gap-2">
        <button type="button" className={btnLine} onClick={() => setDay(addDays(day, -7))} aria-label="Semana anterior">‹</button>
        <button type="button" className={`${btnLine} flex-1`} onClick={() => setDay(todayInMadrid())}>Hoy</button>
        <input type="date" aria-label="Ir a una fecha" className={`${inputCls} w-auto`} value={day} onChange={(e) => e.target.value && setDay(e.target.value)} />
        <button type="button" className={btnLine} onClick={() => setDay(addDays(day, 7))} aria-label="Semana siguiente">›</button>
      </div>

      <div className="grid grid-cols-7 gap-1" role="group" aria-label="Semana">
        {Array.from({ length: 7 }, (_, i) => {
          const d = addDays(week, i);
          const n = (appts ?? []).filter((a) => dayOf(a.starts_at) === d && a.status !== "cancelled").length;
          const p = dayParts(d);
          return (
            <button key={d} type="button" aria-pressed={d === day} onClick={() => setDay(d)} className={`flex min-h-16 flex-col items-center justify-center rounded border text-sm ${d === day ? "border-accent bg-accent text-on-accent" : "border-line bg-card"}`}>
              <span className="text-xs capitalize">{p.weekday}</span>
              <span className="font-semibold">{p.num}</span>
              <span className="text-[11px]">{n ? `${n} cita${n > 1 ? "s" : ""}` : "—"}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Kpi k="Citas" v={String(live.length)} />
        <Kpi k="Cobrado" v={euros(done.reduce((s, a) => s + a.price_cents, 0))} />
        <Kpi k="Por atender" v={String(pending.length)} />
      </div>

      {appts === null ? (
        <div className="h-40 animate-pulse rounded bg-surface" aria-busy="true" aria-label="Cargando citas" />
      ) : today.length === 0 ? (
        <Empty>No hay citas este día. Pulsa «+ Cita» para apuntar una.</Empty>
      ) : (
        <ul className="space-y-2">
          {today.map((a) => (
            <li key={a.id}>
              <button type="button" onClick={() => setOpen(a)} className={`${card} flex w-full items-center gap-3 p-3 text-left hover:border-fg`}>
                <span className="w-12 text-sm font-semibold">{timeOf(a.starts_at)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{fullName(a.customer)}</span>
                  <span className="block truncate text-sm text-muted">{a.service?.name} · {euros(a.price_cents)}{a.source === "walk_in" ? " · sin cita" : ""}</span>
                </span>
                <span className={`rounded px-2 py-1 text-xs font-semibold ${STATUS_CLASS[a.status]}`}>{STATUS_LABEL[a.status]}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {open && <ApptSheet appt={open} onClose={() => setOpen(null)} onSaved={() => { setOpen(null); load(); }} onCustomer={onCustomer} />}
      {creating && employeeId && <NewSheet day={day} services={services.filter((s) => s.active)} employeeId={employeeId} onClose={() => setCreating(false)} onSaved={() => { setCreating(false); load(); }} />}
    </div>
  );
}

function Kpi({ k, v }: { k: string; v: string }) {
  return (
    <div className={`${card} p-3`}>
      <p className="text-xs text-muted">{k}</p>
      <p className="text-xl font-semibold">{v}</p>
    </div>
  );
}

function ApptSheet({ appt, onClose, onSaved, onCustomer }: { appt: Appt; onClose: () => void; onSaved: () => void; onCustomer: (id: string) => void }) {
  const db = authClient();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notes, setNotes] = useState(appt.internal_notes ?? "");
  const [moveDay, setMoveDay] = useState(dayOf(appt.starts_at));
  const [moveTime, setMoveTime] = useState(timeOf(appt.starts_at));
  const [confirmCancel, setConfirmCancel] = useState(false);

  async function run(fn: () => PromiseLike<{ error: { message: string } | null }>) {
    setBusy(true);
    setError(null);
    const { error } = await fn();
    setBusy(false);
    if (error) setError(adminError(error.message));
    else onSaved();
  }
  const setStatus = (s: Status) => run(() => db.rpc("admin_set_status", { p_id: appt.id, p_status: s }));
  const phone = appt.customer?.phone;
  const active = appt.status === "pending" || appt.status === "confirmed";
  const reminder = `Hola ${appt.customer?.first_name ?? ""}, te recordamos tu cita en ${site.name}: ${longDate(appt.starts_at).toLowerCase()} a las ${timeOf(appt.starts_at)} (${appt.service?.name ?? "corte"}). Estamos en ${site.street}, Arganda del Rey. Si no puedes venir, avísanos por aquí. ¡Te esperamos!`;

  return (
    <Sheet title={`${timeOf(appt.starts_at)} · ${fullName(appt.customer)}`} onClose={onClose}>
      <dl className={`${card} divide-y divide-line px-3 text-sm`}>
        <Row k="Servicio" v={`${appt.service?.name ?? ""} · ${euros(appt.price_cents)}`} />
        <Row k="Estado" v={STATUS_LABEL[appt.status]} />
        <Row k="Reserva" v={`${appt.code} · ${appt.source === "online" ? "online" : appt.source === "walk_in" ? "sin cita" : "manual"}`} />
        {phone && <Row k="Teléfono" v={phone} />}
        {appt.customer_notes && <Row k="Nota del cliente" v={appt.customer_notes} />}
      </dl>

      <div className="grid grid-cols-2 gap-2">
        {appt.status === "pending" && <button type="button" disabled={busy} className={btnMain} onClick={() => setStatus("confirmed")}>Confirmar</button>}
        {active && <button type="button" disabled={busy} className={btnMain} onClick={() => setStatus("completed")}>Completada</button>}
        {active && <button type="button" disabled={busy} className={btnLine} onClick={() => setStatus("no_show")}>No presentado</button>}
        {!active && <button type="button" disabled={busy} className={btnLine} onClick={() => setStatus("confirmed")}>Reabrir cita</button>}
        {phone && <a className={btnLine} href={`tel:${phone}`}>Llamar</a>}
        {phone && <a className={btnLine} href={`https://wa.me/${phone.replace("+", "")}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
        {appt.customer && <button type="button" className={btnLine} onClick={() => onCustomer(appt.customer!.id)}>Ficha del cliente</button>}
        {phone && active && <a className={btnMain} href={`https://wa.me/${phone.replace("+", "")}?text=${encodeURIComponent(reminder)}`} target="_blank" rel="noopener noreferrer">Recordatorio</a>}
      </div>

      {active && (
        <div className={`${card} space-y-3 p-3`}>
          <p className="text-sm font-semibold">Cambiar día u hora</p>
          <div className="grid grid-cols-2 gap-2">
            <input type="date" aria-label="Nuevo día" className={inputCls} value={moveDay} onChange={(e) => setMoveDay(e.target.value)} />
            <input type="time" aria-label="Nueva hora" step={300} className={inputCls} value={moveTime} onChange={(e) => setMoveTime(e.target.value)} />
          </div>
          <button type="button" disabled={busy || !moveDay || !moveTime} className={`${btnLine} w-full`} onClick={() => run(() => db.rpc("admin_reschedule", { p_id: appt.id, p_starts_at: madridToIso(moveDay, moveTime) }))}>
            Mover cita
          </button>
        </div>
      )}

      <Field label="Observaciones internas">
        <textarea rows={3} className={`${inputCls} py-2`} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>
      <button type="button" disabled={busy} className={`${btnLine} w-full`} onClick={() => run(() => db.from("appointments").update({ internal_notes: notes.trim() || null }).eq("id", appt.id))}>
        Guardar observaciones
      </button>

      {active &&
        (confirmCancel ? (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={busy} className={`${btnRed} bg-danger text-bg`} onClick={() => setStatus("cancelled")}>Sí, cancelar</button>
            <button type="button" className={btnLine} onClick={() => setConfirmCancel(false)}>No</button>
          </div>
        ) : (
          <button type="button" className={`${btnRed} w-full`} onClick={() => setConfirmCancel(true)}>Cancelar cita</button>
        ))}
      <ErrorNote>{error}</ErrorNote>
    </Sheet>
  );
}

function NewSheet({ day, services, employeeId, onClose, onSaved }: { day: string; services: Svc[]; employeeId: string; onClose: () => void; onSaved: () => void }) {
  const db = authClient();
  const [f, setF] = useState({ serviceId: services[0]?.id ?? "", day, time: "", first: "", last: "", phone: "", notes: "", walkIn: false });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    if (!f.serviceId || !f.day || !f.time) return setError("Elige servicio, día y hora.");
    setBusy(true);
    setError(null);
    const { error } = await db.rpc("admin_create_appointment", {
      p_service_id: f.serviceId,
      p_employee_id: employeeId,
      p_starts_at: madridToIso(f.day, f.time),
      p_first_name: f.first,
      p_last_name: f.last,
      p_phone: f.phone,
      p_notes: f.notes,
      p_source: f.walkIn ? "walk_in" : "manual",
    });
    setBusy(false);
    if (error) setError(adminError(error.message));
    else onSaved();
  }

  return (
    <Sheet title="Nueva cita" onClose={onClose}>
      <Field label="Servicio">
        <select className={inputCls} value={f.serviceId} onChange={(e) => setF({ ...f, serviceId: e.target.value })}>
          {services.map((s) => (
            <option key={s.id} value={s.id}>{s.name} · {euros(s.price_cents)} · {s.duration_min} min</option>
          ))}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Día"><input type="date" className={inputCls} value={f.day} onChange={(e) => setF({ ...f, day: e.target.value })} /></Field>
        <Field label="Hora"><input type="time" step={300} className={inputCls} value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} /></Field>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Nombre"><input className={inputCls} value={f.first} onChange={(e) => setF({ ...f, first: e.target.value })} /></Field>
        <Field label="Apellidos (opcional)"><input className={inputCls} value={f.last} onChange={(e) => setF({ ...f, last: e.target.value })} /></Field>
      </div>
      <Field label="Teléfono (opcional)"><input type="tel" inputMode="tel" className={inputCls} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
      <Field label="Observaciones (opcional)"><textarea rows={2} className={`${inputCls} py-2`} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" className="size-5 accent-accent" checked={f.walkIn} onChange={(e) => setF({ ...f, walkIn: e.target.checked })} />
        Ha venido sin reserva
      </label>
      <ErrorNote>{error}</ErrorNote>
      <button type="button" disabled={busy} className={`${btnMain} w-full`} onClick={save}>{busy ? "Guardando…" : "Guardar cita"}</button>
    </Sheet>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4 py-2.5">
      <dt className="text-muted">{k}</dt>
      <dd className="text-right font-semibold">{v}</dd>
    </div>
  );
}
