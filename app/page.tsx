import Image from "next/image";
import Link from "next/link";
import { T } from "@/components/i18n/I18n";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { Logo3D } from "@/components/site/Logo3D";
import { MobileNav } from "@/components/site/MobileNav";
import { OpenBadge } from "@/components/site/OpenBadge";
import { Reviews } from "@/components/site/Reviews";
import { Reveal } from "@/components/site/Reveal";
import { Services } from "@/components/site/Services";
import { VideoReel } from "@/components/site/VideoReel";
import { asset } from "@/lib/asset";
import { site } from "@/lib/site";
import { btnPrimary, h2 } from "@/lib/ui";

const STEPS = [
  ["step.1.t", "step.1.d"],
  ["step.2.t", "step.2.d"],
  ["step.3.t", "step.3.d"],
] as const;
const btnWhite = "press inline-flex min-h-14 items-center justify-center rounded-full bg-white px-8 text-base font-bold text-ink transition-transform hover:scale-[1.03]";
const btnGlass = "inline-flex min-h-14 items-center justify-center rounded-full border border-white/50 bg-white/10 px-8 text-base font-semibold text-white backdrop-blur transition-colors hover:bg-white/20";

export default function Home() {
  return (
    <>
      <Header />
      <main>
        <section className="relative isolate flex min-h-[88dvh] flex-col justify-end overflow-hidden bg-ink text-white">
          <Image src={asset("/media/local.jpg")} alt="" fill priority sizes="100vw" className="hero-bg -z-20 object-cover" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-accent/75 to-ink/30" aria-hidden="true" />
          <div className="rise mx-auto w-full max-w-6xl space-y-6 px-5 pb-28 pt-24 md:pb-20">
            <Logo3D />
            <OpenBadge />
            <h1 className="max-w-2xl text-[2.75rem] font-medium leading-[1.08] tracking-tight sm:text-7xl">
              <span className="line"><span><T k="hero.line1" /></span></span>
              <span className="line"><span style={{ animationDelay: "120ms" }}><T k="hero.line2" /></span></span>
            </h1>
            <p className="max-w-md text-lg text-white/80"><T k="hero.lead" /></p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/reservar" className={btnWhite}><T k="cta.book" /></Link>
              <a href={site.whatsapp} target="_blank" rel="noopener noreferrer" className={btnGlass}><T k="cta.whatsapp" /></a>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl space-y-8 px-5 py-16 md:py-24">
          <Reveal className="flex items-end justify-between gap-4">
            <h2 className={h2}><T k="home.services" /></h2>
            <Link href="/servicios" className="text-sm font-semibold underline underline-offset-4"><T k="cta.see_all" /></Link>
          </Reveal>
          <Services />
        </section>

        <section className="border-y border-line bg-card">
          <div className="mx-auto max-w-6xl space-y-8 px-5 py-16 md:py-24">
            <Reveal>
              <h2 className={h2}><T k="home.steps" /></h2>
            </Reveal>
            <ol className="grid gap-3 md:grid-cols-3">
              {STEPS.map(([title, text], i) => (
                <li key={title}>
                  <Reveal delay={i * 120} className="flex h-full gap-4 rounded-xl bg-bg p-5">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-lg font-bold text-on-accent">{i + 1}</span>
                    <span>
                      <span className="block text-lg font-semibold"><T k={title} /></span>
                      <span className="text-muted"><T k={text} /></span>
                    </span>
                  </Reveal>
                </li>
              ))}
            </ol>
            <Reveal>
              <Link href="/reservar" className={`${btnPrimary} w-full md:w-auto`}><T k="cta.start" /></Link>
            </Reveal>
          </div>
        </section>

        <section className="overflow-hidden bg-ink py-16 text-white md:py-24">
          <div className="mx-auto max-w-6xl space-y-8 px-5">
            <Reveal>
              <h2 className={h2}><T k="home.videos" /></h2>
            </Reveal>
            <VideoReel />
            <Link href="/trabajos" className="inline-flex min-h-12 items-center rounded-full border border-white/50 px-6 text-sm font-semibold hover:bg-white/10"><T k="home.all_work" /></Link>
          </div>
        </section>

        <Reviews />

        <section className="mx-auto max-w-6xl px-5 pb-16 md:pb-24">
          <Reveal className="grid overflow-hidden rounded-2xl bg-ink text-white md:grid-cols-2">
            <div className="relative aspect-[16/10] md:aspect-auto">
              <Image src={asset("/media/local.jpg")} alt="Barber Shop Zakaria, C. Virgen del Pilar, 2" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
            </div>
            <div className="space-y-5 p-6 md:p-10">
              <h2 className={h2}><T k="home.visit" /></h2>
              <p className="text-lg text-white/80">
                {site.street}
                <br />
                {site.city}
              </p>
              <p className="text-white/80"><T k="home.visit_d" /></p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link href="/horario" className={btnWhite}><T k="home.hours_map" /></Link>
                <a href={`tel:${site.phoneE164}`} className={btnGlass}><T k="cta.call" /></a>
              </div>
            </div>
          </Reveal>
        </section>

        <section className="bg-accent text-on-accent">
          <Reveal className="mx-auto max-w-6xl px-5 py-20 text-center md:py-28">
            <h2 className="mx-auto max-w-xl text-4xl font-medium tracking-tight sm:text-6xl"><T k="home.cta" /></h2>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/reservar" className={btnWhite}><T k="cta.book" /></Link>
              <Link href="/mis-citas" className={btnGlass}><T k="cta.my_bookings" /></Link>
            </div>
          </Reveal>
        </section>
      </main>
      <Footer />
      <MobileNav />
    </>
  );
}
