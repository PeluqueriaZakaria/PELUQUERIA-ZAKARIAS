import Image from "next/image";
import Link from "next/link";
import { Footer } from "@/components/site/Footer";
import { Gallery } from "@/components/site/Gallery";
import { Header } from "@/components/site/Header";
import { MapEmbed } from "@/components/site/MapEmbed";
import { Hours } from "@/components/site/Hours";
import { Services } from "@/components/site/Services";
import { asset } from "@/lib/asset";
import { site } from "@/lib/site";
import { btnGhost, btnPrimary, eyebrow, h2 } from "@/lib/ui";

export default function Home() {
  return (
    <>
      <Header />
      <main>
        <section className="mx-auto grid max-w-6xl gap-8 px-5 pb-14 pt-8 md:grid-cols-2 md:items-center md:gap-14 md:py-20">
          <div className="rise space-y-6 md:order-1">
            <p className={eyebrow}>Peluquería · Arganda del Rey</p>
            <h1 className="text-[2.5rem] font-medium leading-[1.04] tracking-tight sm:text-6xl">
              Buen corte,
              <br />
              sin complicaciones.
            </h1>
            <p className="max-w-md text-lg text-muted">Elige servicio, día y hora. Reservas en menos de un minuto y sin crear cuenta.</p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/reservar" className={btnPrimary}>Reservar cita</Link>
              <a href={site.whatsapp} target="_blank" rel="noopener noreferrer" className={btnGhost}>WhatsApp</a>
            </div>
          </div>
          <div className="relative aspect-[4/5] overflow-hidden rounded bg-surface">
            <Image src={asset("/media/trabajos/corte-06.jpg")} alt="Cliente con degradado recién hecho en la peluquería" fill priority sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
          </div>
        </section>

        <section className="border-y border-line bg-card">
          <div className="mx-auto grid max-w-6xl gap-6 px-5 py-14 md:grid-cols-[1fr_2fr] md:gap-14">
            <h2 className={h2}>El local</h2>
            <div className="space-y-4 text-lg text-muted">
              <p>
                {site.name} está en {site.street}, en Arganda del Rey. Aquí te atiende Zakarias: degradados, cortes a tijera, barba y diseños a navaja, para adultos, niños y jubilados.
              </p>
              <p>Abrimos todos los días, también el domingo por la mañana.</p>
            </div>
          </div>
        </section>

        <section id="servicios" className="mx-auto max-w-6xl scroll-mt-20 space-y-8 px-5 py-16">
          <div className="space-y-2">
            <p className={eyebrow}>Servicios</p>
            <h2 className={h2}>Servicios y precios</h2>
          </div>
          <Services />
        </section>

        <section id="trabajos" className="scroll-mt-20 border-y border-line bg-card">
          <div className="mx-auto max-w-6xl space-y-8 px-5 py-16">
            <div className="space-y-2">
              <p className={eyebrow}>Trabajos</p>
              <h2 className={h2}>Hecho en el local</h2>
            </div>
            <Gallery />
          </div>
        </section>

        <section id="horario" className="mx-auto grid max-w-6xl scroll-mt-20 gap-10 px-5 py-16 md:grid-cols-2">
          <div className="space-y-6">
            <div className="space-y-2">
              <p className={eyebrow}>Horario</p>
              <h2 className={h2}>Cuándo abrimos</h2>
            </div>
            <Hours />
          </div>
          <div id="ubicacion" className="scroll-mt-20 space-y-6">
            <div className="space-y-2">
              <p className={eyebrow}>Ubicación</p>
              <h2 className={h2}>Dónde estamos</h2>
            </div>
            <p className="text-lg">
              {site.street}
              <br />
              <span className="text-muted">{site.city}</span>
            </p>
            <MapEmbed />
            <div className="flex flex-col gap-3 sm:flex-row">
              <a href={site.maps} target="_blank" rel="noopener noreferrer" className={btnGhost}>Cómo llegar</a>
              <a href={`tel:${site.phoneE164}`} className={btnGhost}>Llamar</a>
            </div>
          </div>
        </section>

        <section className="border-t border-line bg-card">
          <div className="mx-auto grid max-w-6xl gap-8 px-5 py-16 md:grid-cols-2 md:items-center">
            <div className="relative aspect-[4/3] overflow-hidden rounded bg-surface">
              <Image src={asset("/media/fachada.jpg")} alt="Fachada de la peluquería en la calle Virgen del Pilar" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
            </div>
            <div className="space-y-5">
              <p className={eyebrow}>Opiniones</p>
              <h2 className={h2}>Lo que dicen los clientes</h2>
              <p className="text-lg text-muted">Las opiniones están en nuestra ficha de Google Maps, sin filtros. Léelas o deja la tuya después de tu corte.</p>
              <a href={site.maps} target="_blank" rel="noopener noreferrer" className={btnGhost}>Ver opiniones en Google</a>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20 text-center">
          <h2 className="mx-auto max-w-xl text-4xl font-medium tracking-tight sm:text-5xl">¿Te apuntamos?</h2>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/reservar" className={btnPrimary}>Reservar cita</Link>
            <a href={site.whatsapp} target="_blank" rel="noopener noreferrer" className={btnGhost}>Escribir por WhatsApp</a>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
