import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const TITLES: Record<string, string> = {
  new_booking: "Nueva reserva",
  cancelled: "Cita cancelada",
  modified: "Cita modificada",
  daily_summary: "Resumen del día",
};

function when(iso: string) {
  return new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso));
}

Deno.serve(async () => {
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  const { data: cfg } = await db.from("private_config").select("key, value").in("key", ["vapid_public", "vapid_private", "vapid_subject"]);
  const conf = Object.fromEntries((cfg ?? []).map((r) => [r.key, r.value]));
  if (!conf.vapid_public || !conf.vapid_private) return Response.json({ error: "VAPID no configurado" }, { status: 500 });
  webpush.setVapidDetails(conf.vapid_subject ?? "https://peluqueriazakaria.github.io/PELUQUERIA-ZAKARIAS/", conf.vapid_public, conf.vapid_private);

  const { data: rows } = await db
    .from("notifications")
    .select("id, kind, appointment:appointments(code, starts_at, customer:customers(first_name, last_name), service:services(name))")
    .eq("audience", "owner")
    .eq("status", "pending")
    .lte("scheduled_for", new Date().toISOString())
    .order("created_at")
    .limit(25);
  const { data: subs } = await db.from("push_subscriptions").select("id, endpoint, p256dh, auth");

  let sent = 0;
  for (const n of rows ?? []) {
    // deno-lint-ignore no-explicit-any
    const a = n.appointment as any;
    const name = a?.customer ? `${a.customer.first_name} ${a.customer.last_name ?? ""}`.trim() : "Cliente";
    const payload = JSON.stringify({
      title: TITLES[n.kind] ?? "Peluquería Zakarias",
      body: a ? `${name} · ${a.service?.name ?? ""} · ${when(a.starts_at)}` : "",
      tag: n.id,
    });

    let ok = 0;
    let lastError = "";
    for (const s of subs ?? []) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 3600 });
        ok++;
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        lastError = String(status ?? e);
        if (status === 404 || status === 410) await db.from("push_subscriptions").delete().eq("id", s.id);
      }
    }
    sent += ok;
    await db
      .from("notifications")
      .update({ channel: "push", status: ok > 0 ? "sent" : (subs ?? []).length === 0 ? "skipped" : "failed", sent_at: ok > 0 ? new Date().toISOString() : null, error: ok > 0 ? null : lastError || "Sin dispositivos suscritos" })
      .eq("id", n.id);
  }

  return Response.json({ processed: (rows ?? []).length, sent });
});
