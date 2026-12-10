import type { Metadata } from "next";
import { Services } from "@/components/site/Services";
import { CtaBand, PageHead, Shell } from "@/components/site/Shell";

export const metadata: Metadata = { title: "Servicios y precios" };

export default function ServiciosPage() {
  return (
    <Shell>
      <PageHead title="services.title" lead="services.lead" />
      <section className="mx-auto max-w-6xl px-5 py-12 md:py-20">
        <Services />
      </section>
      <CtaBand />
    </Shell>
  );
}
