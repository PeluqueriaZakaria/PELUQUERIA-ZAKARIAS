import type { Metadata } from "next";
import { Gallery } from "@/components/site/Gallery";
import { Reveal } from "@/components/site/Reveal";
import { CtaBand, PageHead, Shell } from "@/components/site/Shell";
import { VideoReel } from "@/components/site/VideoReel";
import { h2 } from "@/lib/ui";

export const metadata: Metadata = { title: "Trabajos" };

export default function TrabajosPage() {
  return (
    <Shell>
      <PageHead eyebrow="Trabajos" title="Hecho en el local" lead="Cortes reales, recién salidos del sillón." />
      <section className="overflow-hidden bg-ink pb-14 text-white">
        <div className="mx-auto max-w-6xl px-5">
          <VideoReel />
        </div>
      </section>
      <section className="mx-auto max-w-6xl space-y-8 px-5 py-14 md:py-20">
        <Reveal><h2 className={h2}>Fotos</h2></Reveal>
        <Reveal><Gallery /></Reveal>
      </section>
      <CtaBand />
    </Shell>
  );
}
