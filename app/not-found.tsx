import Link from "next/link";
import { Shell } from "@/components/site/Shell";
import { btnGhost, btnPrimary } from "@/lib/ui";

export default function NotFound() {
  return (
    <Shell>
      <section className="mx-auto flex min-h-[60dvh] max-w-xl flex-col justify-center gap-6 px-5 py-16">
        <h1 className="text-5xl font-medium tracking-tight">Esta página no existe</h1>
        <p className="text-lg text-muted">Puede que el enlace esté mal escrito o que la hayamos movido.</p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href="/reservar" className={btnPrimary}>Reservar cita</Link>
          <Link href="/" className={btnGhost}>Ir al inicio</Link>
        </div>
      </section>
    </Shell>
  );
}
