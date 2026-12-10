"use client";

import { useState } from "react";
import { site } from "@/lib/site";

const SRC = `https://www.google.com/maps?q=${encodeURIComponent(`${site.street}, ${site.city}`)}&output=embed`;

export function MapEmbed() {
  const [show, setShow] = useState(false);
  if (show) {
    return <iframe title={`Mapa de ${site.name}`} src={SRC} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-80 w-full rounded border border-line" />;
  }
  return (
    <div className="flex h-80 w-full flex-col items-center justify-center gap-4 rounded border border-line bg-surface px-6 text-center">
      <p className="max-w-xs text-sm text-muted">El mapa lo sirve Google Maps y usa sus propias cookies. Solo se carga si lo pides.</p>
      <button type="button" onClick={() => setShow(true)} className="inline-flex min-h-11 items-center rounded-full border border-fg px-5 text-sm font-semibold transition-colors hover:bg-fg hover:text-bg">
        Ver mapa
      </button>
    </div>
  );
}
