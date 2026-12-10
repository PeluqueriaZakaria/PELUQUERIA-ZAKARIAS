"use client";

import { useCallback, useEffect, useState } from "react";
import { btnLine, btnMain, btnRed, card, Empty, ErrorNote, Field, inputCls } from "@/components/admin/ui";
import { adminError, APPT_SELECT, type Appt, STATUS_CLASS, STATUS_LABEL } from "@/lib/admin/types";
import { euros, longDate, timeOf } from "@/lib/format";
import { authClient } from "@/lib/supabase/auth";

type Customer = { id: string; first_name: string; last_name: string | null; phone: string | null; email: string | null; created_at: string; no_show_reset_at?: string | null };
type Note = { id: string; body: string; created_at: string };
type Reward = { id: string; name: string; visits_required: number };

export function Clients({ openId, onOpen }: { openId: string | null; onOpen: (id: string | null) => void }) {
  const db = authClient();
  const [q, setQ] = useState("");
  const [list, setList] = useState<Customer[] | null>(null);
  const [total, setTotal] = useState<number | null>(null);

  useEffect(() => {
    const t = setTimeout(async () => {
      let query = db.from("customers").select("id, first_name, last_name, phone, email, created_at", { count: "exact" }).order("created_at", { ascending: false }).limit(60);
      const term = q.trim().replace(/[%,()]/g, "");
      if (term) query = query.or(`first_name.ilike.%${term}%,last_name.ilike.%${term}%,phone.ilike.%${term}%`);
      const { data, count } = await query;
      setList(data ?? []);
      setTotal(count ?? null);
    }, 250);
    return () => clearTimeout(t);
  }, [db, q, openId]);

  if (openId) return <Detail id={openId} onBack={() => onOpen(null)} />;

  return (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Clientes</h1>
        {total !== null && <span className="text-sm text-muted">{total} en total</span>}
      </div>
      <input type="search" aria-label="Buscar cliente" placeholder="Buscar por nombre o teléfono" className={inputCls} value={q} onChange={(e) => setQ(e.target.value)} />
      {list === null ? (
        <div className="h-40 animate-pulse rounded bg-surface" aria-busy="true" aria-label="Cargando clientes" />
      ) : list.length === 0 ? (
        <Empty>{q ? "Ningún cliente coincide con la búsqueda." : "Aún no hay clientes. Aparecerán aquí con la primera reserva."}</Empty>
      ) : (
        <ul className="space-y-2">
          {list.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => onOpen(c.id)} className={`${card} flex w-full items-center justify-between gap-3 p-3 text-left hover:border-fg`}>
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{c.first_name} {c.last_name}</span>
                  <span className="block text-sm text-muted">{c.phone ?? "Sin teléfono"}</span>
                </span>
                <span aria-hidden="true" className="text-muted">›</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Detail({ id, onBack }: { id: string; onBack: () => void }) {
  const db = authClient();
  const [c, setC] = useState<Customer | null>(null);
  const [appts, setAppts] = useState<Appt[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [stamps, setStamps] = useState(0);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [maxNoShows, setMaxNoShows] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    const [cu, ap, no, lo, re, st] = await Promise.all([
      db.from("customers").select("id, first_name, last_name, phone, email, created_at, no_show_reset_at").eq("id", id).single(),
      db.from("appointments").select(APPT_SELECT).eq("customer_id", id).order("starts_at", { ascending: false }),
      db.from("customer_notes").select("id, body, created_at").eq("customer_id", id).order("created_at", { ascending: false }),
      db.from("loyalty_accounts").select("stamps").eq("customer_id", id).maybeSingle(),
      db.from("rewards").select("id, name, visits_required").eq("active", true).order("visits_required"),
      db.from("business_settings").select("max_no_shows").eq("id", 1).single(),
    ]);
    setMaxNoShows(st.data?.max_no_shows ?? 0);
    setC(cu.data);
    setAppts((ap.data as unknown as Appt[]) ?? []);
    setNotes(no.data ?? []);
    setStamps(lo.data?.stamps ?? 0);
    setRewards(re.data ?? []);
  }, [db, id]);

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);

  if (!c) return <div className="h-60 animate-pulse rounded bg-surface" aria-busy="true" aria-label="Cargando ficha" />;

  const done = appts.filter((a) => a.status === "completed");
  const spent = done.reduce((s, a) => s + a.price_cents, 0);
  const now = new Date().toISOString();
  const next = [...appts].reverse().find((a) => a.starts_at > now && (a.status === "pending" || a.status === "confirmed"));
  const last = done[0];
  const span = done.length > 1 ? (new Date(done[0].starts_at).getTime() - new Date(done[done.length - 1].starts_at).getTime()) / 86400000 / (done.length - 1) : null;

  const missed = appts.filter((a) => a.status === "no_show" && (!c.no_show_reset_at || a.starts_at > c.no_show_reset_at)).length;
  const blocked = maxNoShows > 0 && missed >= maxNoShows;

  async function save() {
    setError(null);
    setSaved(false);
    const { error } = await db.from("customers").update({ first_name: c!.first_name.trim(), last_name: c!.last_name?.trim() || null, phone: c!.phone?.trim() || null, email: c!.email?.trim() || null }).eq("id", id);
    if (error) setError(error.message.includes("phone") ? "Ese teléfono no es válido o ya lo tiene otro cliente (formato +34600123456)." : adminError(error.message));
    else setSaved(true);
  }

  return (
    <div className="space-y-4">
      <button type="button" onClick={onBack} className="text-sm font-semibold underline underline-offset-4">‹ Clientes</button>
      <h1 className="text-2xl font-semibold tracking-tight">{c.first_name} {c.last_name}</h1>

      <div className="grid grid-cols-2 gap-2">
        <Stat k="Visitas" v={String(done.length)} />
        <Stat k="Gastado" v={euros(spent)} />
        <Stat k="Última visita" v={last ? longDate(last.starts_at) : "—"} />
        <Stat k="Próxima cita" v={next ? `${longDate(next.starts_at)} ${timeOf(next.starts_at)}` : "—"} />
        <Stat k="Frecuencia" v={span ? `cada ${Math.round(span)} días` : "—"} />
        <Stat k="Sellos" v={String(stamps)} />
      </div>

      {missed > 0 && (
        <div className={`space-y-3 rounded border p-4 ${blocked ? "border-danger/50 bg-danger/5" : "border-line bg-card"}`}>
          <p className="text-sm font-semibold">{blocked ? `Bloqueado para reservar online: ${missed} plantones.` : `${missed} ${missed === 1 ? "plantón" : "plantones"}.`}</p>
          {blocked && (
            <button
              type="button"
              className="min-h-11 w-full rounded-full border border-fg px-4 text-sm font-semibold"
              onClick={async () => {
                const { error } = await db.from("customers").update({ no_show_reset_at: new Date().toISOString() }).eq("id", id);
                if (error) setError(adminError(error.message));
                else load();
              }}
            >
              Desbloquear reservas online
            </button>
          )}
        </div>
      )}

      {rewards.map((r) => (
        <div key={r.id} className={`${card} flex items-center justify-between gap-3 p-3`}>
          <span className="text-sm"><span className="font-semibold">{r.name}</span> · {r.visits_required} sellos</span>
          <button
            type="button"
            disabled={stamps < r.visits_required}
            className={btnLine}
            onClick={async () => {
              const { error } = await db.rpc("redeem_reward", { p_customer_id: id, p_reward_id: r.id });
              if (error) setError(adminError(error.message));
              else load();
            }}
          >
            Canjear
          </button>
        </div>
      ))}

      <div className={`${card} space-y-3 p-3`}>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Nombre"><input className={inputCls} value={c.first_name} onChange={(e) => setC({ ...c, first_name: e.target.value })} /></Field>
          <Field label="Apellidos"><input className={inputCls} value={c.last_name ?? ""} onChange={(e) => setC({ ...c, last_name: e.target.value })} /></Field>
        </div>
        <Field label="Teléfono"><input type="tel" className={inputCls} value={c.phone ?? ""} onChange={(e) => setC({ ...c, phone: e.target.value })} /></Field>
        <Field label="Email"><input type="email" className={inputCls} value={c.email ?? ""} onChange={(e) => setC({ ...c, email: e.target.value })} /></Field>
        <p className="text-xs text-muted">Cliente desde {longDate(c.created_at)}</p>
        <button type="button" className={`${btnMain} w-full`} onClick={save}>Guardar datos</button>
        {saved && <p role="status" className="text-sm font-medium text-accent">Guardado.</p>}
        <ErrorNote>{error}</ErrorNote>
      </div>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Notas privadas</h2>
        <div className="flex gap-2">
          <input aria-label="Nueva nota" placeholder="Añadir nota…" className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} />
          <button
            type="button"
            disabled={!note.trim()}
            className={btnMain}
            onClick={async () => {
              const { data: u } = await db.auth.getUser();
              const { error } = await db.from("customer_notes").insert({ customer_id: id, body: note.trim(), author_id: u.user?.id });
              if (!error) {
                setNote("");
                load();
              }
            }}
          >
            Añadir
          </button>
        </div>
        {notes.map((n) => (
          <p key={n.id} className={`${card} p-3 text-sm`}>{n.body}<span className="mt-1 block text-xs text-muted">{longDate(n.created_at)}</span></p>
        ))}
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Historial</h2>
        {appts.length === 0 && <Empty>Sin citas todavía.</Empty>}
        {appts.map((a) => (
          <div key={a.id} className={`${card} flex items-center justify-between gap-3 p-3 text-sm`}>
            <span>
              <span className="block font-semibold">{longDate(a.starts_at)} · {timeOf(a.starts_at)}</span>
              <span className="text-muted">{a.service?.name} · {euros(a.price_cents)}</span>
            </span>
            <span className={`rounded px-2 py-1 text-xs font-semibold ${STATUS_CLASS[a.status]}`}>{STATUS_LABEL[a.status]}</span>
          </div>
        ))}
      </section>

      <section className="space-y-2 border-t border-line pt-4">
        {confirmDelete ? (
          <div className="space-y-3 rounded border border-danger/50 bg-danger/5 p-4">
            <p className="text-sm font-semibold">¿Borrar a {c.first_name} para siempre? Se borran sus datos, sus {appts.length} citas (también las pendientes), sus notas y sus sellos. Los cobros ya registrados se quedan en Caja. No se puede deshacer.</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={deleting}
                className="min-h-12 rounded-full bg-danger px-4 text-sm font-semibold text-bg disabled:opacity-50"
                onClick={async () => {
                  setDeleting(true);
                  const { error } = await db.rpc("admin_delete_customer", { p_customer_id: id });
                  setDeleting(false);
                  if (error) {
                    setError(adminError(error.message));
                    setConfirmDelete(false);
                  } else onBack();
                }}
              >
                {deleting ? "Borrando…" : "Sí, borrar"}
              </button>
              <button type="button" className={btnLine} onClick={() => setConfirmDelete(false)}>No</button>
            </div>
          </div>
        ) : (
          <button type="button" className={`${btnRed} w-full`} onClick={() => setConfirmDelete(true)}>Borrar cliente</button>
        )}
      </section>
    </div>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div className={`${card} p-3`}>
      <p className="text-xs text-muted">{k}</p>
      <p className="font-semibold">{v}</p>
    </div>
  );
}
