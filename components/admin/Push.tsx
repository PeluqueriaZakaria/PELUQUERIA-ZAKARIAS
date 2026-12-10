"use client";

import { useEffect, useState } from "react";
import { btnLine, btnMain, card, ErrorNote } from "@/components/admin/ui";
import { asset } from "@/lib/asset";
import { site } from "@/lib/site";
import { authClient } from "@/lib/supabase/auth";

type State = "checking" | "unsupported" | "needs-install" | "off" | "on" | "blocked";
type InstallEvent = Event & { prompt: () => Promise<void> };

function keyBytes(base64: string) {
  const raw = atob((base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export function Push() {
  const db = authClient();
  const [state, setState] = useState<State>("checking");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const [standalone, setStandalone] = useState(true);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstall(e as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    const t = setTimeout(async () => {
      const isStandalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
      const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
      setStandalone(isStandalone);
      setIos(isIos);
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return setState(isIos && !isStandalone ? "needs-install" : "unsupported");
      if (Notification.permission === "denied") return setState("blocked");
      const reg = await navigator.serviceWorker.getRegistration(asset("/"));
      const sub = await reg?.pushManager.getSubscription();
      setState(sub ? "on" : "off");
    }, 0);
    return () => {
      clearTimeout(t);
      window.removeEventListener("beforeinstallprompt", onPrompt);
    };
  }, []);

  async function enable() {
    setBusy(true);
    setError(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "blocked" : "off");
        return;
      }
      const reg = await navigator.serviceWorker.register(asset("/sw.js"), { scope: asset("/") });
      await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(site.vapidPublicKey) }));
      const json = sub.toJSON();
      const { data: u } = await db.auth.getUser();
      const { error } = await db.from("push_subscriptions").upsert({ profile_id: u.user?.id, endpoint: sub.endpoint, p256dh: json.keys?.p256dh, auth: json.keys?.auth, user_agent: navigator.userAgent.slice(0, 200) }, { onConflict: "endpoint" });
      if (error) throw new Error(error.message);
      setState("on");
    } catch {
      setError("No se han podido activar las notificaciones en este dispositivo. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    const reg = await navigator.serviceWorker.getRegistration(asset("/"));
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      await db.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
      await sub.unsubscribe();
    }
    setState("off");
    setBusy(false);
  }

  return (
    <section className={`${card} space-y-3 p-3`}>
      <h2 className="text-lg font-semibold">App y notificaciones</h2>

      {!standalone && (
        <div className="space-y-2 rounded bg-soft p-3 text-sm">
          <p className="font-semibold text-accent">Instala el panel como app</p>
          {install ? (
            <button type="button" className={`${btnMain} w-full`} onClick={() => install.prompt().then(() => setInstall(null))}>Instalar app</button>
          ) : ios ? (
            <p>En iPhone: abre esta página en Safari, pulsa el botón Compartir y elige «Añadir a pantalla de inicio». Después abre el panel desde el icono nuevo.</p>
          ) : (
            <p>En Android: abre el menú ⋮ de Chrome y elige «Instalar aplicación» o «Añadir a pantalla de inicio».</p>
          )}
        </div>
      )}

      {state === "checking" && <p className="text-sm text-muted">Comprobando…</p>}
      {state === "needs-install" && <p className="text-sm text-muted">En iPhone las notificaciones solo funcionan con el panel instalado en la pantalla de inicio (iOS 16.4 o posterior). Instálalo y vuelve a este apartado.</p>}
      {state === "unsupported" && <p className="text-sm text-muted">Este navegador no admite notificaciones push.</p>}
      {state === "blocked" && <p className="text-sm text-muted">Las notificaciones están bloqueadas para esta web. Actívalas en los ajustes del navegador o del móvil y vuelve aquí.</p>}
      {state === "off" && (
        <>
          <p className="text-sm text-muted">Recibe un aviso en este móvil cada vez que un cliente reserve o cancele.</p>
          <button type="button" disabled={busy} className={`${btnMain} w-full`} onClick={enable}>{busy ? "Activando…" : "Activar notificaciones en este móvil"}</button>
        </>
      )}
      {state === "on" && (
        <>
          <p className="text-sm font-medium text-accent">Notificaciones activadas en este dispositivo.</p>
          <button type="button" disabled={busy} className={`${btnLine} w-full`} onClick={disable}>Desactivar en este dispositivo</button>
        </>
      )}
      <ErrorNote>{error}</ErrorNote>
    </section>
  );
}
