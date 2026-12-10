"use client";

import type { Session } from "@supabase/supabase-js";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Agenda } from "@/components/admin/Agenda";
import { Cash } from "@/components/admin/Cash";
import { Clients } from "@/components/admin/Clients";
import { Settings } from "@/components/admin/Settings";
import { btnLine, btnMain, ErrorNote, Field, inputCls } from "@/components/admin/ui";
import { site } from "@/lib/site";
import { authClient } from "@/lib/supabase/auth";

const TABS = ["Agenda", "Clientes", "Caja", "Ajustes"] as const;
type Tab = (typeof TABS)[number];
type Access = "checking" | "granted" | "denied";

export function AdminApp() {
  const db = authClient();
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [access, setAccess] = useState<Access>("checking");
  const [tab, setTab] = useState<Tab>("Agenda");
  const [customerId, setCustomerId] = useState<string | null>(null);

  useEffect(() => {
    db.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = db.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, [db]);

  const uid = session?.user.id;
  useEffect(() => {
    if (!uid) return;
    let alive = true;
    (async () => {
      const { data } = await db.from("profiles").select("id").eq("id", uid).maybeSingle();
      if (data) return alive && setAccess("granted");
      const claim = await db.rpc("claim_owner", { p_name: "Zakarias" });
      if (alive) setAccess(claim.data === true ? "granted" : "denied");
    })();
    return () => {
      alive = false;
    };
  }, [db, uid]);

  const signOut = () => db.auth.signOut().then(() => setAccess("checking"));

  if (session === undefined || (session && access === "checking")) return <div className="mx-auto min-h-dvh max-w-2xl animate-pulse bg-card" aria-busy="true" aria-label="Cargando panel" />;
  if (!session) return <Login />;
  if (access === "denied") {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-5">
        <h1 className="text-3xl font-medium tracking-tight">Sin acceso al panel</h1>
        <p className="text-muted">La cuenta {session.user.email} no pertenece al personal de {site.name}.</p>
        <button type="button" className={btnLine} onClick={signOut}>Cerrar sesión</button>
      </main>
    );
  }

  return (
    <div className="mx-auto min-h-dvh max-w-2xl pb-24">
      <header className="flex items-center justify-between border-b border-line bg-card px-5 py-3">
        <p className="text-sm font-semibold uppercase tracking-[0.2em]">{site.short} · Panel</p>
        <Link href="/" className="text-sm font-semibold underline underline-offset-4">Ver web</Link>
      </header>
      <main className="px-5 py-5">
        {tab === "Agenda" && <Agenda onCustomer={(id) => { setCustomerId(id); setTab("Clientes"); }} />}
        {tab === "Clientes" && <Clients openId={customerId} onOpen={setCustomerId} />}
        {tab === "Caja" && <Cash />}
        {tab === "Ajustes" && <Settings email={session.user.email ?? ""} onSignOut={signOut} />}
      </main>
      <nav aria-label="Panel" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto grid max-w-2xl grid-cols-4">
          {TABS.map((t) => (
            <button key={t} type="button" aria-current={t === tab ? "page" : undefined} onClick={() => { setTab(t); if (t !== "Clientes") setCustomerId(null); }} className={`min-h-14 text-sm ${t === tab ? "font-bold text-accent" : "font-medium text-muted"}`}>
              {t}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

function Login() {
  const db = authClient();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMsg(null);
    if (mode === "in") {
      const { error } = await db.auth.signInWithPassword({ email: email.trim(), password });
      if (error) setError(error.message.includes("confirm") ? "Confirma primero tu email con el enlace que te enviamos." : "Email o contraseña incorrectos.");
    } else {
      const { data, error } = await db.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: window.location.href } });
      if (error) setError(password.length < 6 ? "La contraseña debe tener al menos 6 caracteres." : "No se ha podido crear la cuenta. Revisa el email.");
      else if (!data.session) setMsg("Cuenta creada. Abre el enlace de confirmación que te hemos enviado por email y vuelve a entrar.");
    }
    setBusy(false);
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-5">
      <div className="space-y-2">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted">{site.name}</p>
        <h1 className="text-4xl font-medium tracking-tight">{mode === "in" ? "Panel del negocio" : "Crear cuenta del negocio"}</h1>
      </div>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email"><input type="email" autoComplete="email" required className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Contraseña"><input type="password" autoComplete={mode === "in" ? "current-password" : "new-password"} required minLength={6} className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        <ErrorNote>{error}</ErrorNote>
        {msg && <p role="status" className="rounded bg-soft px-3 py-2 text-sm font-medium text-accent">{msg}</p>}
        <button type="submit" disabled={busy} className={`${btnMain} w-full`}>{busy ? "Un momento…" : mode === "in" ? "Entrar" : "Crear cuenta"}</button>
      </form>
      <button type="button" className="text-sm font-semibold underline underline-offset-4" onClick={() => { setMode(mode === "in" ? "up" : "in"); setError(null); setMsg(null); }}>
        {mode === "in" ? "Primera vez: crear la cuenta del negocio" : "Ya tengo cuenta: entrar"}
      </button>
      <Link href="/" className="text-sm text-muted underline underline-offset-4">Volver a la web</Link>
    </main>
  );
}
