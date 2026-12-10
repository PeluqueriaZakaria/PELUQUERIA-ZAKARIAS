import type { Metadata } from "next";
import { T } from "@/components/i18n/I18n";
import { Hours } from "@/components/site/Hours";
import { MapEmbed } from "@/components/site/MapEmbed";
import { Reviews } from "@/components/site/Reviews";
import { Reveal } from "@/components/site/Reveal";
import { CtaBand, PageHead, Shell } from "@/components/site/Shell";
import { site } from "@/lib/site";
import { btnGhost, h2 } from "@/lib/ui";

export const metadata: Metadata = { title: "Horario y ubicación" };

export default function HorarioPage() {
  return (
    <Shell>
      <PageHead title="hours.title" lead="hours.lead" vars={{ street: site.street }} />
      <section className="mx-auto grid max-w-6xl gap-12 px-5 py-14 md:grid-cols-2 md:py-20">
        <Reveal className="space-y-6">
          <h2 className={h2}><T k="hours.h" /></h2>
          <Hours />
        </Reveal>
        <Reveal className="space-y-6" delay={120}>
          <h2 className={h2}><T k="hours.where" /></h2>
          <p className="text-lg">
            {site.street}
            <br />
            <span className="text-muted">{site.city}</span>
          </p>
          <MapEmbed />
          <div className="flex flex-col gap-3 sm:flex-row">
            <a href={site.maps} target="_blank" rel="noopener noreferrer" className={btnGhost}><T k="cta.directions" /></a>
            <a href={`tel:${site.phoneE164}`} className={btnGhost}><T k="cta.call" /></a>
            <a href={site.whatsapp} target="_blank" rel="noopener noreferrer" className={btnGhost}><T k="cta.whatsapp" /></a>
          </div>
        </Reveal>
      </section>
      <Reviews />
      <CtaBand />
    </Shell>
  );
}
