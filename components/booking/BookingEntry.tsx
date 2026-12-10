"use client";

import Link from "next/link";
import { Wizard } from "@/components/booking/Wizard";
import { useCatalog } from "@/hooks/useCatalog";
import { site } from "@/lib/site";
import { btnGhost, btnPrimary } from "@/lib/ui";

export function BookingEntry() {
  const state = useCatalog();

  if (state.status === "loading") return <div className="mx-auto min-h-dvh max-w-xl animate-pulse bg-card" aria-busy="true" aria-label="Cargando" />;

  const catalog = state.status === "ready" ? state.catalog : null;
  if (!catalog || !catalog.config?.booking_enabled || catalog.services.length === 0) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-6 px-5 py-16">
        <h1 className="text-4xl font-medium tracking-tight">Las reservas online abren muy pronto</h1>
        <p className="text-lg text-muted">Mientras tanto, pide tu cita por teléfono o WhatsApp y te damos hora al momento.</p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <a href={site.whatsapp} target="_blank" rel="noopener noreferrer" className={btnPrimary}>Escribir por WhatsApp</a>
          <a href={`tel:${site.phoneE164}`} className={btnGhost}>Llamar al {site.phoneDisplay}</a>
        </div>
        <Link href="/" className="text-sm font-semibold underline underline-offset-4">Volver al inicio</Link>
      </main>
    );
  }

  return <Wizard catalog={catalog} />;
}
