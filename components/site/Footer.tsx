"use client";

import Image from "next/image";
import Link from "next/link";
import { useI18n } from "@/components/i18n/I18n";
import { asset } from "@/lib/asset";
import { site } from "@/lib/site";

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 sm:grid-cols-3">
        <div className="space-y-2">
          <Image src={asset("/media/logo.png")} alt="Barber Shop Zakaria" width={1000} height={699} className="h-20 w-auto" />
          <p className="text-sm text-white/70">{site.street}<br />{site.city}</p>
        </div>
        <div className="space-y-2 text-sm">
          <p className="font-semibold">{t("footer.contact")}</p>
          <p><a className="underline underline-offset-4" href={`tel:${site.phoneE164}`}>{site.phoneDisplay}</a></p>
          <p><a className="underline underline-offset-4" href={site.whatsapp} target="_blank" rel="noopener noreferrer">{t("cta.whatsapp")}</a></p>
          <p><Link className="underline underline-offset-4" href="/horario">{t("nav.hours")}</Link></p>
        </div>
        <div className="space-y-2 text-sm">
          <p className="font-semibold">{t("footer.legal")}</p>
          <p><Link className="underline underline-offset-4" href="/privacidad">{t("footer.privacy")}</Link></p>
          <p><Link className="underline underline-offset-4" href="/aviso-legal">{t("footer.notice")}</Link></p>
          <p><Link className="underline underline-offset-4" href="/cookies">{t("footer.cookies")}</Link></p>
        </div>
      </div>
      <p className="border-t border-white/15 px-5 pb-24 pt-5 text-center text-xs text-white/60 md:pb-5">© {site.name}</p>
    </footer>
  );
}
