import { site } from "@/lib/site";

function offsetMs(at: Date) {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: site.timezone, hour12: false, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
    .formatToParts(at)
    .reduce<Record<string, number>>((a, x) => (x.type === "literal" ? a : { ...a, [x.type]: Number(x.value) }), {});
  return Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second) - Math.floor(at.getTime() / 1000) * 1000;
}

export function madridToIso(day: string, time = "00:00") {
  const [y, m, d] = day.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  const first = guess - offsetMs(new Date(guess));
  return new Date(guess - offsetMs(new Date(first))).toISOString();
}

export function dayOf(iso: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: site.timezone }).format(new Date(iso));
}

export function mondayOf(day: string) {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
