import { site } from "@/lib/site";

const tz = site.timezone;
const LOCALES: Record<string, string> = { es: "es-ES", en: "en-GB", ro: "ro-RO", ar: "ar-u-nu-latn" };
let locale = LOCALES.es;

export function setLocale(lang: string) {
  locale = LOCALES[lang] ?? LOCALES.es;
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function euros(cents: number) {
  return new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", minimumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);
}

export function hhmm(time: string) {
  return time.slice(0, 5);
}

export function timeOf(iso: string) {
  return new Intl.DateTimeFormat("es-ES", { timeZone: tz, hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso));
}

export function hourOf(iso: string) {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", hour12: false }).format(new Date(iso)));
}

export function longDate(iso: string) {
  return cap(new Intl.DateTimeFormat(locale, { timeZone: tz, weekday: "long", day: "numeric", month: "long" }).format(new Date(iso)));
}

export function shortDate(iso: string) {
  return new Intl.DateTimeFormat(locale, { timeZone: tz, day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
}

export function todayInMadrid(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(now);
}

export function addDays(day: string, n: number) {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function isoWeekday(day: string) {
  const d = new Date(`${day}T12:00:00Z`).getUTCDay();
  return d === 0 ? 7 : d;
}

export function dayParts(day: string) {
  const d = new Date(`${day}T12:00:00Z`);
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...o }).format(d);
  return { weekday: f({ weekday: "short" }).replace(".", ""), num: new Intl.DateTimeFormat("es-ES", { timeZone: "UTC", day: "numeric" }).format(d), month: f({ month: "long" }), long: cap(f({ weekday: "long", day: "numeric", month: "long" })) };
}
