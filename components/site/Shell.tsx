import Link from "next/link";
import { T } from "@/components/i18n/I18n";
import type { Key } from "@/lib/i18n/dict";
import type { ReactNode } from "react";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { MobileNav } from "@/components/site/MobileNav";

export function Shell({ children }: { children: ReactNode }) {
  return (
    <>
      <Header />
      <main>{children}</main>
      <Footer />
      <MobileNav />
    </>
  );
}

export function PageHead({ title, lead, vars }: { title: Key; lead?: Key; vars?: Record<string, string> }) {
  return (
    <section className="bg-ink text-white">
      <div className="rise mx-auto max-w-6xl space-y-3 px-5 pb-12 pt-14 md:pb-16 md:pt-20">
        <h1 className="text-5xl font-medium tracking-tight sm:text-6xl"><T k={title} /></h1>
        {lead && <p className="max-w-xl text-lg text-white/75"><T k={lead} vars={vars} /></p>}
      </div>
    </section>
  );
}

export function CtaBand() {
  return (
    <section className="bg-accent text-on-accent">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-5 py-16 text-center md:py-20">
        <h2 className="text-4xl font-medium tracking-tight sm:text-5xl"><T k="home.cta" /></h2>
        <Link href="/reservar" className="inline-flex min-h-14 items-center justify-center rounded-full bg-white px-8 text-base font-bold text-ink transition-transform hover:scale-[1.03] active:scale-[0.98]">
          <T k="cta.book" />
        </Link>
      </div>
    </section>
  );
}
