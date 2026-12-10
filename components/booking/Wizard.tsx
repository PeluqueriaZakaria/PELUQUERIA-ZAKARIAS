"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import { asset } from "@/lib/asset";
import { createBooking, getSlots, SLOT_TAKEN } from "@/lib/booking/api";
import { addDays, dayParts, euros, hourOf, isoWeekday, longDate, timeOf, todayInMadrid } from "@/lib/format";
import { btnPrimary } from "@/lib/ui";
import type { Catalog } from "@/types";

const STEPS = ["Servicio", "Profesional", "Día y hora", "Tus datos", "Confirmar"] as const;

type Form = { firstName: string; lastName: string; phone: string; email: string; notes: string; privacy: boolean; marketing: boolean };

const EMPTY: Form = { firstName: "", lastName: "", phone: "", email: "", notes: "", privacy: false, marketing: false };

const input = "min-h-12 w-full rounded border border-line bg-card px-3.5 text-base text-fg placeholder:text-muted/70";
const label = "text-sm font-semibold";

export function Wizard({ catalog }: { catalog: Catalog }) {
  const router = useRouter();
  const params = useSearchParams();
  const { services, employees, hours, config } = catalog;

  const preset = services.find((s) => s.slug === params.get("servicio"))?.id ?? null;
  const [serviceId, setServiceId] = useState<string | null>(preset);
  const [employeeId, setEmployeeId] = useState<string | null>(employees.length === 1 ? employees[0].id : null);
  const [step, setStep] = useState(preset ? 2 : 1);
  const [day, setDay] = useState<string | null>(null);
  const [slots, setSlots] = useState<string[] | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [form, setForm] = useState<Form>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [loadingSlots, startSlots] = useTransition();
  const [sending, startSend] = useTransition();
  const request = useRef(0);
  const top = useRef<HTMLDivElement>(null);

  const service = services.find((s) => s.id === serviceId) ?? null;
  const employee = employees.find((e) => e.id === employeeId) ?? null;
  const available = employees.filter((e) => !serviceId || e.service_ids.includes(serviceId));

  function go(n: number) {
    setError(null);
    setStep(n);
    top.current?.scrollIntoView({ block: "start" });
  }

  function loadDay(d: string, sId = serviceId, eId = employeeId) {
    if (!sId || !eId) return;
    setDay(d);
    setSlot(null);
    setSlots(null);
    setError(null);
    const id = ++request.current;
    startSlots(async () => {
      const res = await getSlots({ serviceId: sId, employeeId: eId, day: d });
      if (id !== request.current) return;
      if (res.ok) setSlots(res.data);
      else {
        setSlots([]);
        setError(res.error);
      }
    });
  }

  function confirm() {
    if (!service || !employee || !slot) return;
    setError(null);
    startSend(async () => {
      const res = await createBooking({ serviceId: service.id, employeeId: employee.id, startsAt: slot, ...form, privacy: form.privacy as true });
      if (res.ok) {
        router.push(`/reserva?c=${res.data.code}&t=${res.data.token}`);
        return;
      }
      setError(res.error);
      if (res.error === SLOT_TAKEN && day) {
        loadDay(day);
        setStep(3);
      }
    });
  }

  const formError = !form.firstName.trim()
    ? "Escribe tu nombre."
    : form.phone.replace(/\D/g, "").length < 9
      ? "Escribe un teléfono válido."
      : !form.privacy
        ? "Acepta la política de privacidad para continuar."
        : null;

  return (
    <div ref={top} className="mx-auto flex min-h-dvh max-w-xl scroll-mt-0 flex-col">
      <header className="sticky top-0 z-20 border-b border-line bg-card">
        <div className="flex items-center gap-2 px-3 py-2.5">
          {step === 1 ? (
            <Link href="/" aria-label="Volver al inicio" className="flex size-11 items-center justify-center rounded-full hover:bg-surface">
              <Arrow />
            </Link>
          ) : (
            <button type="button" onClick={() => go(step - 1)} aria-label="Paso anterior" className="flex size-11 items-center justify-center rounded-full hover:bg-surface">
              <Arrow />
            </button>
          )}
          <h1 className="flex-1 text-lg font-semibold">{STEPS[step - 1]}</h1>
          <span className="pr-2 text-sm text-muted">
            Paso {step} de {STEPS.length}
          </span>
        </div>
        <div className="h-1 bg-surface" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={step} aria-label="Progreso de la reserva">
          <div className="h-full bg-accent transition-[width] duration-300" style={{ width: `${(step / STEPS.length) * 100}%` }} />
        </div>
      </header>

      <div key={step} className="rise flex-1 px-5 py-5">
        {step === 1 && (
          <ul className="divide-y divide-line border-y border-line">
            {services.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => {
                    setServiceId(s.id);
                    setSlot(null);
                    setDay(null);
                    setSlots(null);
                    const fits = employees.filter((e) => e.service_ids.includes(s.id));
                    if (fits.length === 1) setEmployeeId(fits[0].id);
                    else if (employeeId && !fits.some((e) => e.id === employeeId)) setEmployeeId(null);
                    go(2);
                  }}
                  aria-pressed={s.id === serviceId}
                  className="flex w-full items-center gap-3 py-3 text-left"
                >
                  {s.image_url && (
                    <span className="relative size-14 shrink-0 overflow-hidden rounded bg-surface">
                      <Image src={asset(s.image_url)} alt="" fill sizes="56px" className="object-cover object-[50%_30%]" />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{s.name}</span>
                    {s.description && <span className="block truncate text-sm text-muted">{s.description}</span>}
                  </span>
                  <span className="font-semibold">{euros(s.price_cents)}</span>
                  <span className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold ${s.id === serviceId ? "bg-accent text-on-accent" : "border border-fg"}`}>
                    {s.id === serviceId ? "Elegido" : "Elegir"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {step === 2 && (
          <div className="space-y-3">
            {available.length === 0 && <p className="text-muted">Ahora mismo nadie ofrece este servicio. Elige otro.</p>}
            {available.map((e) => (
              <button
                key={e.id}
                type="button"
                aria-pressed={e.id === employeeId}
                onClick={() => {
                  setEmployeeId(e.id);
                  setSlot(null);
                  go(3);
                  loadDay(day ?? firstOpenDay(hours, config.max_advance_days), serviceId, e.id);
                }}
                className={`flex w-full items-center gap-4 rounded border p-4 text-left transition-colors ${e.id === employeeId ? "border-accent bg-soft" : "border-line bg-card hover:border-fg"}`}
              >
                <span className="flex size-14 items-center justify-center rounded-full bg-accent text-xl font-semibold text-on-accent" aria-hidden="true">
                  {e.name.charAt(0)}
                </span>
                <span className="flex-1">
                  <span className="block text-lg font-semibold">{e.name}</span>
                  <span className="block text-sm text-muted">Peluquero</span>
                </span>
                <span className="text-sm font-semibold text-accent">{e.id === employeeId ? "Continuar" : "Elegir"}</span>
              </button>
            ))}
          </div>
        )}

        {step === 3 && (
          <DayAndTime
            hours={hours}
            maxDays={config.max_advance_days}
            day={day}
            slots={slots}
            slot={slot}
            loading={loadingSlots}
            onDay={(d) => loadDay(d)}
            onSlot={setSlot}
          />
        )}

        {step === 4 && (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (formError) setError(formError);
              else go(5);
            }}
            noValidate
            id="datos"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="firstName" className={label}>Nombre</label>
                <input id="firstName" autoComplete="given-name" required maxLength={60} className={input} value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="lastName" className={label}>Apellidos <span className="font-normal text-muted">(opcional)</span></label>
                <input id="lastName" autoComplete="family-name" maxLength={80} className={input} value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="phone" className={label}>Teléfono</label>
              <input id="phone" type="tel" inputMode="tel" autoComplete="tel" required placeholder="600 123 456" className={input} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="email" className={label}>Email <span className="font-normal text-muted">(opcional)</span></label>
              <input id="email" type="email" autoComplete="email" className={input} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="notes" className={label}>Observaciones <span className="font-normal text-muted">(opcional)</span></label>
              <textarea id="notes" rows={3} maxLength={500} className={`${input} py-3`} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
            <label className="flex items-start gap-3 text-sm text-muted">
              <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-accent" checked={form.privacy} onChange={(e) => setForm({ ...form, privacy: e.target.checked })} />
              <span>
                He leído y acepto la{" "}
                <Link href="/privacidad" target="_blank" className="font-semibold text-fg underline underline-offset-4">política de privacidad</Link>. Usaremos tus datos para gestionar tu cita.
              </span>
            </label>
            <label className="flex items-start gap-3 text-sm text-muted">
              <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-accent" checked={form.marketing} onChange={(e) => setForm({ ...form, marketing: e.target.checked })} />
              <span>Quiero recibir avisos y promociones de la peluquería (opcional).</span>
            </label>
          </form>
        )}

        {step === 5 && service && employee && slot && (
          <dl className="divide-y divide-line rounded border border-line bg-card px-4">
            <Row k="Servicio" v={service.name} />
            <Row k="Fecha" v={longDate(slot)} />
            <Row k="Hora" v={timeOf(slot)} />
            <Row k="Profesional" v={employee.name} />
            <Row k="A nombre de" v={`${form.firstName} ${form.lastName}`.trim()} />
            <Row k="Teléfono" v={form.phone} />
            <div className="flex items-baseline justify-between gap-4 py-3.5">
              <dt className="text-sm text-muted">Total · se paga en el local</dt>
              <dd className="text-2xl font-semibold">{euros(service.price_cents)}</dd>
            </div>
          </dl>
        )}

        {error && (
          <p role="alert" className="mt-4 rounded border border-danger/40 bg-danger/5 px-4 py-3 text-sm font-medium text-danger">
            {error}
          </p>
        )}
      </div>

      {step >= 3 && (
        <footer className="sticky bottom-0 z-20 space-y-3 border-t border-line bg-card px-5 pb-5 pt-3.5">
          {service && (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-semibold">{service.name}</p>
                <p className="truncate text-sm text-muted">
                  {slot ? `${longDate(slot)} · ${timeOf(slot)}` : "Elige día y hora"}
                  {employee ? ` · con ${employee.name}` : ""}
                </p>
              </div>
              <p className="text-lg font-semibold">{euros(service.price_cents)}</p>
            </div>
          )}
          {step === 3 && (
            <button type="button" className={`${btnPrimary} w-full`} disabled={!slot} onClick={() => go(4)}>
              Continuar
            </button>
          )}
          {step === 4 && (
            <button type="submit" form="datos" className={`${btnPrimary} w-full`}>
              Revisar reserva
            </button>
          )}
          {step === 5 && (
            <button type="button" className={`${btnPrimary} w-full`} disabled={sending} onClick={confirm}>
              {sending ? "Reservando…" : "Confirmar reserva"}
            </button>
          )}
        </footer>
      )}
    </div>
  );
}

function firstOpenDay(hours: Catalog["hours"], maxDays: number) {
  const today = todayInMadrid();
  for (let i = 0; i <= maxDays; i++) {
    const d = addDays(today, i);
    if (hours.some((h) => h.weekday === isoWeekday(d))) return d;
  }
  return today;
}

function DayAndTime(props: {
  hours: Catalog["hours"];
  maxDays: number;
  day: string | null;
  slots: string[] | null;
  slot: string | null;
  loading: boolean;
  onDay: (d: string) => void;
  onSlot: (s: string) => void;
}) {
  const { hours, maxDays, day, slots, slot, loading, onDay, onSlot } = props;
  const days = useMemo(() => {
    const today = todayInMadrid();
    return Array.from({ length: maxDays + 1 }, (_, i) => {
      const d = addDays(today, i);
      return { d, open: hours.some((h) => h.weekday === isoWeekday(d)), ...dayParts(d) };
    });
  }, [hours, maxDays]);

  const current = days.find((x) => x.d === day);
  const morning = slots?.filter((s) => hourOf(s) < 15) ?? [];
  const evening = slots?.filter((s) => hourOf(s) >= 15) ?? [];

  return (
    <div className="space-y-5">
      <div className="flex items-baseline justify-between">
        <p className="text-base font-semibold first-letter:uppercase">{current ? current.long : "Elige un día"}</p>
      </div>
      <div className="no-scrollbar -mx-5 flex snap-x gap-1.5 overflow-x-auto px-5 pb-1" role="group" aria-label="Día">
        {days.map((x) => (
          <button
            key={x.d}
            type="button"
            disabled={!x.open}
            aria-pressed={x.d === day}
            aria-label={x.long + (x.open ? "" : ", cerrado")}
            onClick={() => onDay(x.d)}
            className={`flex min-h-16 w-14 shrink-0 snap-start flex-col items-center justify-center gap-0.5 rounded border transition-colors ${
              x.d === day ? "border-accent bg-accent text-on-accent" : x.open ? "border-line bg-card hover:border-fg" : "border-transparent text-muted line-through"
            }`}
          >
            <span className="text-xs font-medium capitalize">{x.weekday}</span>
            <span className="text-lg font-semibold">{x.num}</span>
          </button>
        ))}
      </div>

      {loading || (day && slots === null) ? (
        <div className="grid grid-cols-4 gap-2" aria-busy="true" aria-label="Cargando horas">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="h-11 animate-pulse rounded bg-surface" />
          ))}
        </div>
      ) : !day ? (
        <p className="rounded border border-dashed border-line p-6 text-center text-muted">Toca un día para ver las horas libres.</p>
      ) : slots && slots.length === 0 ? (
        <p className="rounded border border-dashed border-line p-6 text-center text-muted">No quedan horas libres este día. Prueba con otro.</p>
      ) : (
        <>
          <SlotGroup title="Mañana" items={morning} slot={slot} onSlot={onSlot} />
          <SlotGroup title="Tarde" items={evening} slot={slot} onSlot={onSlot} />
        </>
      )}
    </div>
  );
}

function SlotGroup({ title, items, slot, onSlot }: { title: string; items: string[]; slot: string | null; onSlot: (s: string) => void }) {
  if (items.length === 0) return null;
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold text-muted">{title}</p>
      <div className="grid grid-cols-4 gap-2">
        {items.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={s === slot}
            onClick={() => onSlot(s)}
            className={`min-h-11 rounded border text-sm transition-colors ${s === slot ? "border-accent bg-accent font-semibold text-on-accent" : "border-line bg-card font-medium hover:border-fg"}`}
          >
            {timeOf(s)}
          </button>
        ))}
      </div>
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

function Arrow() {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </svg>
  );
}
