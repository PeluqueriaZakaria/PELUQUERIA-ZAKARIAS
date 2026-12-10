import Link from "next/link";
import { T } from "@/components/i18n/I18n";
import { Shell } from "@/components/site/Shell";
import { btnGhost, btnPrimary } from "@/lib/ui";

export default function NotFound() {
  return (
    <Shell>
      <section className="mx-auto flex min-h-[60dvh] max-w-xl flex-col justify-center gap-6 px-5 py-16">
        <h1 className="text-5xl font-medium tracking-tight"><T k="nf.title" /></h1>
        <p className="text-lg text-muted"><T k="nf.lead" /></p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href="/reservar" className={btnPrimary}><T k="cta.book" /></Link>
          <Link href="/" className={btnGhost}><T k="nf.home" /></Link>
        </div>
      </section>
    </Shell>
  );
}
