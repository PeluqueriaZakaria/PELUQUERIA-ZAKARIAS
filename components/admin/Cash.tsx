"use client";

import { useCallback, useEffect, useState } from "react";
import { btnLine, btnMain, card, Empty, ErrorNote, Field, inputCls } from "@/components/admin/ui";
import { dayOf, madridToIso, mondayOf } from "@/lib/admin/time";
import { adminError } from "@/lib/admin/types";
import { addDays, dayParts, euros, longDate, timeOf, todayInMadrid } from "@/lib/format";
import { authClient } from "@/lib/supabase/auth";

type Pay = { id: string; amount_cents: number; method: string; concept: string | null; paid_at: string; appointment: { service: { name: string } | null } | null };

const METHOD: Record<string, string> = { cash: "Efectivo", card: "Tarjeta", bizum: "Bizum", other: "Otro" };

export function Cash() {
  const db = authClient();
  const [pays, setPays] = useState<Pay[] | null>(null);
  const [future, setFuture] = useState({ count: 0, cents: 0 });
  const [customers, setCustomers] = useState<number | null>(null);
  const [form, setForm] = useState({ amount: "", concept: "", method: "cash" });
  const [error, setError] = useState<string | null>(null);
  const today = todayInMadrid();
  const year = `${today.slice(0, 4)}-01-01`;

  const load = useCallback(async () => {
    const [p, f, c] = await Promise.all([
      db.from("payment_records").select("id, amount_cents, method, concept, paid_at, appointment:appointments(service:services(name))").gte("paid_at", madridToIso(year)).order("paid_at", { ascending: false }),
      db.from("appointments").select("price_cents").in("status", ["pending", "confirmed"]).gt("starts_at", new Date().toISOString()),
      db.from("customers").select("id", { count: "exact", head: true }),
    ]);
    setPays((p.data as unknown as Pay[]) ?? []);
    setFuture({ count: f.data?.length ?? 0, cents: (f.data ?? []).reduce((s, a) => s + a.price_cents, 0) });
    setCustomers(c.count ?? null);
  }, [db, year]);

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);

  if (pays === null) return <div className="h-60 animate-pulse rounded bg-surface" aria-busy="true" aria-label="Cargando caja" />;

  const sum = (from: string) => pays.filter((p) => dayOf(p.paid_at) >= from).reduce((s, p) => s + p.amount_cents, 0);
  const month = `${today.slice(0, 7)}-01`;
  const monthPays = pays.filter((p) => dayOf(p.paid_at) >= month);
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  const perDay = days.map((d) => pays.filter((p) => dayOf(p.paid_at) === d).reduce((s, p) => s + p.amount_cents, 0));
  const max = Math.max(...perDay, 1);
  const byService = new Map<string, { n: number; cents: number }>();
  for (const p of monthPays) {
    const k = p.appointment?.service?.name ?? "Ingreso manual";
    const v = byService.get(k) ?? { n: 0, cents: 0 };
    byService.set(k, { n: v.n + 1, cents: v.cents + p.amount_cents });
  }
  const top = [...byService.entries()].sort((a, b) => b[1].cents - a[1].cents);

  async function add() {
    const cents = Math.round(Number(form.amount.replace(",", ".")) * 100);
    if (!Number.isFinite(cents) || cents <= 0) return setError("Escribe un importe válido.");
    setError(null);
    const { data: u } = await db.auth.getUser();
    const { error } = await db.from("payment_records").insert({ amount_cents: cents, concept: form.concept.trim() || "Ingreso manual", method: form.method, created_by: u.user?.id });
    if (error) return setError(adminError(error.message));
    setForm({ amount: "", concept: "", method: "cash" });
    load();
  }

  function exportCsv() {
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const rows = [["Fecha", "Hora", "Concepto", "Servicio", "Método", "Importe (EUR)"].join(";")].concat(
      pays!.map((p) => [dayOf(p.paid_at), timeOf(p.paid_at), esc(p.concept ?? ""), esc(p.appointment?.service?.name ?? ""), METHOD[p.method] ?? p.method, (p.amount_cents / 100).toFixed(2).replace(".", ",")].join(";")),
    );
    const url = URL.createObjectURL(new Blob(["﻿" + rows.join("\r\n")], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `movimientos-${today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Caja</h1>
      <div className="grid grid-cols-2 gap-2">
        <Stat k="Hoy" v={euros(sum(today))} />
        <Stat k="Esta semana" v={euros(sum(mondayOf(today)))} />
        <Stat k="Este mes" v={euros(sum(month))} />
        <Stat k="Este año" v={euros(sum(year))} />
        <Stat k="Ticket medio (mes)" v={monthPays.length ? euros(Math.round(monthPays.reduce((s, p) => s + p.amount_cents, 0) / monthPays.length)) : "—"} />
        <Stat k="Clientes" v={customers === null ? "—" : String(customers)} />
      </div>
      <div className={`${card} p-3`}>
        <p className="text-xs text-muted">Reservas futuras (aún no cobradas)</p>
        <p className="font-semibold">{future.count} citas · {euros(future.cents)}</p>
      </div>

      <section className={`${card} space-y-3 p-3`}>
        <h2 className="text-sm font-semibold">Cobrado en los últimos 14 días</h2>
        <div className="flex h-32 items-end gap-1" role="img" aria-label={`Ingresos diarios de los últimos 14 días, máximo ${euros(max)}`}>
          {perDay.map((v, i) => (
            <div key={days[i]} className="flex flex-1 flex-col items-center justify-end gap-1" title={`${dayParts(days[i]).long}: ${euros(v)}`}>
              <div className={`w-full rounded-sm ${days[i] === today ? "bg-accent" : "bg-line"}`} style={{ height: `${Math.round((v / max) * 96)}px` }} />
              <span className="text-[10px] text-muted">{dayParts(days[i]).num}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Servicios más rentables (mes)</h2>
        {top.length === 0 ? (
          <Empty>Todavía no hay cobros este mes.</Empty>
        ) : (
          top.map(([name, v]) => (
            <div key={name} className={`${card} flex justify-between gap-3 p-3 text-sm`}>
              <span><span className="font-semibold">{name}</span> · {v.n}</span>
              <span className="font-semibold">{euros(v.cents)}</span>
            </div>
          ))
        )}
      </section>

      <section className={`${card} space-y-3 p-3`}>
        <h2 className="text-sm font-semibold">Registrar ingreso manual</h2>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Importe (€)"><input inputMode="decimal" className={inputCls} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></Field>
          <Field label="Método">
            <select className={inputCls} value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
              {Object.entries(METHOD).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Concepto"><input className={inputCls} value={form.concept} onChange={(e) => setForm({ ...form, concept: e.target.value })} /></Field>
        <ErrorNote>{error}</ErrorNote>
        <button type="button" className={`${btnMain} w-full`} onClick={add}>Añadir ingreso</button>
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Movimientos del año</h2>
          <button type="button" className={btnLine} disabled={pays.length === 0} onClick={exportCsv}>Exportar CSV</button>
        </div>
        {pays.length === 0 && <Empty>Los cobros aparecen aquí al marcar una cita como completada.</Empty>}
        {pays.slice(0, 40).map((p) => (
          <div key={p.id} className={`${card} flex justify-between gap-3 p-3 text-sm`}>
            <span>
              <span className="block font-semibold">{p.appointment?.service?.name ?? p.concept}</span>
              <span className="text-muted">{longDate(p.paid_at)} · {METHOD[p.method] ?? p.method}</span>
            </span>
            <span className="font-semibold">{euros(p.amount_cents)}</span>
          </div>
        ))}
      </section>
    </div>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div className={`${card} p-3`}>
      <p className="text-xs text-muted">{k}</p>
      <p className="text-xl font-semibold">{v}</p>
    </div>
  );
}
