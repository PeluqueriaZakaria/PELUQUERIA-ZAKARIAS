import type { Metadata } from "next";
import { Hours } from "@/components/site/Hours";
import { MapEmbed } from "@/components/site/MapEmbed";
import { Reveal } from "@/components/site/Reveal";
import { CtaBand, PageHead, Shell } from "@/components/site/Shell";
import { site } from "@/lib/site";
import { btnGhost, h2 } from "@/lib/ui";

export const metadata: Metadata = { title: "Horario y ubicación" };

export default function HorarioPage() {
  return (
    <Shell>
      <PageHead eyebrow="Horario y ubicación" title="Ven a vernos" lead={`${site.street}, Arganda del Rey. Abrimos todos los días.`} />
      <section className="mx-auto grid max-w-6xl gap-12 px-5 py-14 md:grid-cols-2 md:py-20">
        <Reveal className="space-y-6">
          <h2 className={h2}>Horario</h2>
          <Hours />
        </Reveal>
        <Reveal className="space-y-6" delay={120}>
          <h2 className={h2}>Dónde estamos</h2>
          <p className="text-lg">
            {site.street}
            <br />
            <span className="text-muted">{site.city}</span>
          </p>
          <MapEmbed />
          <div className="flex flex-col gap-3 sm:flex-row">
            <a href={site.maps} target="_blank" rel="noopener noreferrer" className={btnGhost}>Cómo llegar</a>
            <a href={`tel:${site.phoneE164}`} className={btnGhost}>Llamar</a>
            <a href={site.whatsapp} target="_blank" rel="noopener noreferrer" className={btnGhost}>WhatsApp</a>
          </div>
        </Reveal>
      </section>
      <section className="border-t border-line bg-card">
        <Reveal className="mx-auto max-w-3xl space-y-5 px-5 py-16 text-center">
          <h2 className={h2}>Lo que dicen los clientes</h2>
          <p className="text-lg text-muted">Las opiniones están en nuestra ficha de Google Maps, sin filtros. Léelas o deja la tuya después de tu corte.</p>
          <a href={site.maps} target="_blank" rel="noopener noreferrer" className={btnGhost}>Ver opiniones en Google</a>
        </Reveal>
      </section>
      <CtaBand />
    </Shell>
  );
}
