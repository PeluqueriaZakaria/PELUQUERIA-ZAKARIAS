import Link from "next/link";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";

export function Legal({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-2xl space-y-6 px-5 py-14" lang="es" dir="ltr">
        <h1 className="text-4xl font-medium tracking-tight">{title}</h1>
        <div className="space-y-4 text-muted [&_h2]:pt-4 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-fg [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-fg">{children}</div>
        <Link href="/" className="inline-block text-sm font-semibold underline underline-offset-4">Volver al inicio</Link>
      </main>
      <Footer />
    </>
  );
}
