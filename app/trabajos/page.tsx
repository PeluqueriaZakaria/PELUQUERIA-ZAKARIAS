import type { Metadata } from "next";
import { T } from "@/components/i18n/I18n";
import { Gallery } from "@/components/site/Gallery";
import { Reveal } from "@/components/site/Reveal";
import { CtaBand, PageHead, Shell } from "@/components/site/Shell";
import { VideoReel } from "@/components/site/VideoReel";
import { h2 } from "@/lib/ui";

export const metadata: Metadata = { title: "Trabajos" };

export default function TrabajosPage() {
  return (
    <Shell>
      <PageHead title="work.title" lead="work.lead" />
      <section className="overflow-hidden bg-ink pb-14 text-white">
        <div className="mx-auto max-w-6xl px-5">
          <VideoReel />
        </div>
      </section>
      <section className="mx-auto max-w-6xl space-y-8 px-5 py-14 md:py-20">
        <Reveal><h2 className={h2}><T k="work.photos" /></h2></Reveal>
        <Gallery />
      </section>
      <CtaBand />
    </Shell>
  );
}
