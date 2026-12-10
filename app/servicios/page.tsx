import type { Metadata } from "next";
import { Services } from "@/components/site/Services";
import { CtaBand, PageHead, Shell } from "@/components/site/Shell";

export const metadata: Metadata = { title: "Servicios y precios" };

export default function ServiciosPage() {
  return (
    <Shell>
      <PageHead eyebrow="Servicios" title="Servicios y precios" lead="Toca un servicio para reservarlo. El precio se paga en el local." />
      <section className="mx-auto max-w-6xl px-5 py-12 md:py-20">
        <Services />
      </section>
      <CtaBand />
    </Shell>
  );
}
