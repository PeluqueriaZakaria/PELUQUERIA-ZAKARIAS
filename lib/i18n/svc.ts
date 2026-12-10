import { dict, type Key } from "@/lib/i18n/dict";

type TFn = (k: Key) => string;
type Svc = { slug: string; name: string; description?: string | null };

export function svcName(t: TFn, s: Svc) {
  const k = `svc.${s.slug}` as Key;
  return k in dict.es ? t(k) : s.name;
}

export function svcDesc(t: TFn, s: Svc) {
  const k = `svc.${s.slug}.d` as Key;
  return k in dict.es ? t(k) : (s.description ?? "");
}
