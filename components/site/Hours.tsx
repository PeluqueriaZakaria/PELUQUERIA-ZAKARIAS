"use client";

import { useCatalog } from "@/hooks/useCatalog";
import { hhmm } from "@/lib/format";
import { WEEKDAYS } from "@/lib/site";

export function Hours() {
  const state = useCatalog();

  if (state.status === "loading") return <div className="h-80 animate-pulse rounded bg-surface" aria-busy="true" aria-label="Cargando horario" />;

  const hours = state.status === "ready" ? (state.catalog?.hours ?? []) : [];
  if (hours.length === 0) return <p className="text-muted">Consulta el horario por teléfono.</p>;

  return (
    <dl className="rise divide-y divide-line border-y border-line">
      {WEEKDAYS.map((name, i) => {
        const ranges = hours.filter((h) => h.weekday === i + 1);
        return (
          <div key={name} className="flex justify-between gap-4 py-3">
            <dt className="font-medium">{name}</dt>
            <dd className="text-right text-muted">{ranges.length ? ranges.map((r) => `${hhmm(r.opens)}–${hhmm(r.closes)}`).join(" · ") : "Cerrado"}</dd>
          </div>
        );
      })}
    </dl>
  );
}
