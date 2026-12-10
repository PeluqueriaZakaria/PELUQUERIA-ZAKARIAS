import Link from "next/link";
import { site } from "@/lib/site";

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Link href="/" className="text-sm font-semibold uppercase tracking-[0.2em]">
          {site.short}
        </Link>
        <nav aria-label="Principal" className="hidden items-center gap-7 text-sm font-medium md:flex">
          <Link href="/servicios" className="hover:text-accent">Servicios</Link>
          <Link href="/trabajos" className="hover:text-accent">Trabajos</Link>
          <Link href="/horario" className="hover:text-accent">Horario y ubicación</Link>
          <Link href="/mis-citas" className="hover:text-accent">Mis citas</Link>
        </nav>
        <Link href="/reservar" className="inline-flex min-h-11 items-center rounded-full bg-accent px-5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover">
          Reservar
        </Link>
      </div>
    </header>
  );
}
