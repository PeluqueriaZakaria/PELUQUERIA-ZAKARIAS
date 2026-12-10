"use client";

import Image from "next/image";
import Link from "next/link";
import { useCatalog } from "@/hooks/useCatalog";
import { asset } from "@/lib/asset";
import { euros } from "@/lib/format";
import { site } from "@/lib/site";

export function Services() {
  const state = useCatalog();

  if (state.status === "loading") {
    return (
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Cargando servicios">
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="h-72 animate-pulse rounded bg-surface" />
        ))}
      </ul>
    );
  }

  const services = state.status === "ready" ? (state.catalog?.services ?? []) : [];
  if (services.length === 0) {
    return (
      <p className="rounded border border-line bg-card p-6 text-muted">
        La lista de servicios no está disponible ahora mismo. Llámanos al{" "}
        <a className="underline underline-offset-4" href={`tel:${site.phoneE164}`}>{site.phoneDisplay}</a>.
      </p>
    );
  }

  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {services.map((s) => (
        <li key={s.id} className="rise">
          <Link href={`/reservar?servicio=${s.slug}`} className="group flex h-full flex-col overflow-hidden rounded border border-line bg-card transition-colors hover:border-fg">
            {s.image_url && (
              <div className="relative aspect-[4/3] bg-surface">
                <Image src={asset(s.image_url)} alt="" fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover object-[50%_30%]" />
              </div>
            )}
            <div className="flex flex-1 flex-col gap-1 p-4">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-lg font-semibold">{s.name}</h3>
                <span className="text-lg font-semibold">{euros(s.price_cents)}</span>
              </div>
              {s.description && <p className="text-sm text-muted">{s.description}</p>}
              <span className="mt-3 text-sm font-semibold text-accent underline-offset-4 group-hover:underline">Reservar</span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
