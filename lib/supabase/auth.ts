import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

export function authClient(): SupabaseClient {
  client ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://localhost", process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "missing", {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: "zk-panel" },
  });
  return client;
}
