"use client";

import { useCatalog } from "@/hooks/useCatalog";
import { euros } from "@/lib/format";

const FALLBACK = ["Corte", "Corte + Barba", "Corte con diseño", "Corte a tijera", "Fade niños", "Jubilados"];

export function Ticker() {
  const state = useCatalog();
  const services = state.status === "ready" ? (state.catalog?.services ?? []) : [];
  const items = services.length ? services.map((s) => `${s.name} ${euros(s.price_cents)}`) : FALLBACK;
  const line = [...items, "Abierto los 7 días", "Reserva online en 1 minuto"];

  return (
    <div className="overflow-hidden bg-accent py-2 text-on-accent" aria-hidden="true">
      <div className="marquee flex w-max whitespace-nowrap text-[13px] font-semibold tracking-wide">
        {[0, 1, 2, 3].map((k) => (
          <span key={k} className="flex shrink-0 items-center">
            {line.map((t) => (
              <span key={t} className="flex items-center">
                <span className="px-5">{t}</span>
                <span className="size-1 rounded-full bg-on-accent/60" />
              </span>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}
