"use client";

import { useEffect, useState } from "react";
import { useCatalog } from "@/hooks/useCatalog";
import { hhmm, isoWeekday, todayInMadrid } from "@/lib/format";
import { site } from "@/lib/site";

export function OpenBadge() {
  const state = useCatalog();
  const [now, setNow] = useState<string | null>(null);

  useEffect(() => {
    const tick = () => setNow(new Intl.DateTimeFormat("en-GB", { timeZone: site.timezone, hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date()));
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 60000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  if (state.status !== "ready" || !state.catalog || !now) return <span className="inline-block h-8 w-40" />;
  const today = state.catalog.hours.filter((h) => h.weekday === isoWeekday(todayInMadrid()));
  const current = today.find((h) => hhmm(h.opens) <= now && now < hhmm(h.closes));
  const next = today.find((h) => hhmm(h.opens) > now);

  return (
    <span className="inline-flex items-center gap-2.5 rounded-full bg-white/12 px-3.5 py-1.5 text-sm font-medium text-white backdrop-blur">
      <span className={`size-2.5 rounded-full ${current ? "live-dot bg-ok" : "bg-white/50"}`} />
      {current ? `Abierto ahora · hasta las ${hhmm(current.closes)}` : next ? `Cerrado · abre a las ${hhmm(next.opens)}` : "Cerrado ahora"}
    </span>
  );
}
