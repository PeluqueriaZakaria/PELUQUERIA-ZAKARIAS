"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n/I18n";
import { asset } from "@/lib/asset";

const PHOTOS = [
  { src: "corte-06.jpg", alt: "Degradado medio con flequillo texturizado" },
  { src: "corte-05.jpg", alt: "Fade con línea marcada en la nuca" },
  { src: "corte-07.jpg", alt: "Corte clásico con barba perfilada" },
  { src: "corte-04.jpg", alt: "Rizado con degradado bajo" },
  { src: "corte-03.jpg", alt: "Mechas con nuca en pico" },
  { src: "corte-09.jpg", alt: "Taper fade con peinado lateral" },
  { src: "corte-02.jpg", alt: "Corte con mechas y degradado" },
];

export function Gallery() {
  const [open, setOpen] = useState<number | null>(null);
  const { t } = useI18n();

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((i) => (i === null ? i : (i + 1) % PHOTOS.length));
      if (e.key === "ArrowLeft") setOpen((i) => (i === null ? i : (i + PHOTOS.length - 1) % PHOTOS.length));
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
        {PHOTOS.map((p, i) => (
          <li key={p.src}>
            <button type="button" onClick={() => setOpen(i)} aria-label={`Ampliar foto: ${p.alt}`} className="press group relative block aspect-[3/4] w-full overflow-hidden rounded-xl bg-surface">
              <Image src={asset(`/media/trabajos/${p.src}`)} alt={p.alt} fill sizes="(min-width: 640px) 33vw, 50vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
            </button>
          </li>
        ))}
      </ul>

      {open !== null && (
        <div className="page-in fixed inset-0 z-50 flex flex-col bg-ink text-white" role="dialog" aria-modal="true" aria-label={PHOTOS[open].alt}>
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-sm text-white/70">{open + 1} / {PHOTOS.length}</span>
            <button type="button" onClick={() => setOpen(null)} aria-label="Cerrar" className="flex size-11 items-center justify-center rounded-full bg-white/10">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </div>
          <div className="relative flex-1" onClick={() => setOpen(null)}>
            <Image key={PHOTOS[open].src} src={asset(`/media/trabajos/${PHOTOS[open].src}`)} alt={PHOTOS[open].alt} fill sizes="100vw" className="step-in object-contain" />
          </div>
          <div className="grid grid-cols-2 gap-3 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3">
            <button type="button" className="press min-h-12 rounded-full bg-white/10 font-semibold" onClick={() => setOpen((open + PHOTOS.length - 1) % PHOTOS.length)}>{t("work.prev")}</button>
            <button type="button" className="press min-h-12 rounded-full bg-white font-semibold text-ink" onClick={() => setOpen((open + 1) % PHOTOS.length)}>{t("work.next")}</button>
          </div>
        </div>
      )}
    </>
  );
}
