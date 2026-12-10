import Image from "next/image";
import Link from "next/link";
import { asset } from "@/lib/asset";
import { site } from "@/lib/site";

export function Footer() {
  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 sm:grid-cols-3">
        <div className="space-y-2">
          <Image src={asset("/media/logo.png")} alt="Barber Shop Zakaria" width={1000} height={699} className="h-20 w-auto" />
          <p className="text-sm text-white/70">{site.street}<br />{site.city}</p>
        </div>
        <div className="space-y-2 text-sm">
          <p className="font-semibold">Contacto</p>
          <p><a className="underline underline-offset-4" href={`tel:${site.phoneE164}`}>{site.phoneDisplay}</a></p>
          <p><a className="underline underline-offset-4" href={site.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a></p>
          <p><Link className="underline underline-offset-4" href="/horario">Horario y ubicación</Link></p>
        </div>
        <div className="space-y-2 text-sm">
          <p className="font-semibold">Legal</p>
          <p><Link className="underline underline-offset-4" href="/privacidad">Política de privacidad</Link></p>
          <p><Link className="underline underline-offset-4" href="/aviso-legal">Aviso legal</Link></p>
          <p><Link className="underline underline-offset-4" href="/cookies">Cookies</Link></p>
        </div>
      </div>
      <p className="border-t border-white/15 px-5 pb-24 pt-5 text-center text-xs text-white/60 md:pb-5">© {site.name}</p>
    </footer>
  );
}
