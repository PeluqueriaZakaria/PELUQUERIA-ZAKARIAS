"use client";

import Image from "next/image";
import Link from "next/link";
import { useI18n } from "@/components/i18n/I18n";
import { svcDesc, svcName } from "@/lib/i18n/svc";
import { useCatalog } from "@/hooks/useCatalog";
import { asset } from "@/lib/asset";
import { euros } from "@/lib/format";
import { site } from "@/lib/site";

export function Services() {
  const state = useCatalog();
  const { t } = useI18n();

  if (state.status === "loading") {
    return (
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-3" aria-busy="true" aria-label="…">
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="aspect-[4/5] animate-pulse rounded-xl bg-surface" />
        ))}
      </ul>
    );
  }

  const services = state.status === "ready" ? (state.catalog?.services ?? []) : [];
  if (services.length === 0) {
    return (
      <p className="rounded-xl border border-line bg-card p-6 text-muted">
        {t("services.empty")}{" "}
        <a className="underline underline-offset-4" href={`tel:${site.phoneE164}`}>{site.phoneDisplay}</a>.
      </p>
    );
  }

  return (
    <ul className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      {services.map((s, i) => (
        <li key={s.id} className="rise" style={{ animationDelay: `${i * 60}ms` }}>
          <Link href={`/reservar?servicio=${s.slug}`} className="group relative flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-xl bg-ink text-white">
            {s.image_url && <Image src={asset(s.image_url)} alt="" fill sizes="(min-width: 1024px) 33vw, 50vw" className="object-cover object-top transition-transform duration-700 group-hover:scale-105" />}
            <span className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" aria-hidden="true" />
            <span className="absolute end-3 top-3 rounded-full bg-white px-3 py-1 text-sm font-bold text-ink">{euros(s.price_cents)}</span>
            <span className="relative space-y-1 p-3.5 sm:p-5">
              <span className="block text-lg font-semibold leading-tight sm:text-xl">{svcName(t, s)}</span>
              <span className="hidden text-sm text-white/75 sm:block">{svcDesc(t, s)}</span>
              <span className="inline-flex items-center gap-1 text-sm font-semibold text-white/90">
                {t("nav.book")}
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="transition-transform group-hover:translate-x-1 rtl:-scale-x-100"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
