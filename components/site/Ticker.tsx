"use client";

import { useI18n } from "@/components/i18n/I18n";
import { useCatalog } from "@/hooks/useCatalog";
import { euros } from "@/lib/format";
import { svcName } from "@/lib/i18n/svc";

const SLUGS = ["corte", "corte-barba", "corte-diseno", "tijera", "fade-ninos", "jubilados"];

export function Ticker() {
  const { t } = useI18n();
  const state = useCatalog();
  const services = state.status === "ready" ? (state.catalog?.services ?? []) : [];
  const items: [string, string][] = services.length ? services.map((s) => [svcName(t, s), euros(s.price_cents)]) : SLUGS.map((slug) => [svcName(t, { slug, name: slug }), ""]);
  const line: [string, string][] = [...items, [t("ticker.open7"), ""], [t("ticker.fast"), ""]];

  return (
    <div className="overflow-hidden bg-accent py-2 text-on-accent" aria-hidden="true" dir="ltr">
      <div className="marquee flex w-max whitespace-nowrap text-[13px] font-semibold tracking-wide">
        {[0, 1, 2, 3].map((k) => (
          <span key={k} className="flex shrink-0 items-center">
            {line.map(([name, price]) => (
              <span key={name} className="flex items-center">
                <span className="flex gap-1.5 px-5"><bdi>{name}</bdi>{price && <span>{price}</span>}</span>
                <span className="size-1 rounded-full bg-on-accent/60" />
              </span>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}
