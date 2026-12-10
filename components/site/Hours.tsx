"use client";

import { useI18n } from "@/components/i18n/I18n";
import type { Key } from "@/lib/i18n/dict";
import { useCatalog } from "@/hooks/useCatalog";
import { hhmm } from "@/lib/format";
import { WEEKDAYS } from "@/lib/site";

export function Hours() {
  const state = useCatalog();
  const { t } = useI18n();

  if (state.status === "loading") return <div className="h-80 animate-pulse rounded bg-surface" aria-busy="true" aria-label="…" />;

  const hours = state.status === "ready" ? (state.catalog?.hours ?? []) : [];
  if (hours.length === 0) return <p className="text-muted">{t("hours.ask")}</p>;

  return (
    <dl className="rise divide-y divide-line border-y border-line">
      {WEEKDAYS.map((name, i) => {
        const label = t(`day.${i + 1}` as Key);
        const ranges = hours.filter((h) => h.weekday === i + 1);
        return (
          <div key={name} className="flex justify-between gap-4 py-3">
            <dt className="font-medium">{label}</dt>
            <dd className="text-end text-muted" dir="ltr">{ranges.length ? ranges.map((r) => `${hhmm(r.opens)}–${hhmm(r.closes)}`).join(" · ") : t("hours.closed")}</dd>
          </div>
        );
      })}
    </dl>
  );
}
