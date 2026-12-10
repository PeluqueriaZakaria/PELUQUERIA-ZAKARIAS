"use client";

import Image from "next/image";
import Link from "next/link";
import { LangSwitch, useI18n } from "@/components/i18n/I18n";
import { Ticker } from "@/components/site/Ticker";
import { asset } from "@/lib/asset";
import { site } from "@/lib/site";

export function Header() {
  const { t } = useI18n();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
      <Ticker />
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5">
        <Link href="/" aria-label={`${site.name}, ${t("nav.home")}`} className="flex items-center">
          <Image src={asset("/media/logo.png")} alt="" width={1000} height={699} className="h-12 w-auto" />
        </Link>
        <nav aria-label={t("nav.home")} className="hidden items-center gap-7 text-sm font-medium md:flex">
          <Link href="/servicios" className="hover:text-accent">{t("nav.services")}</Link>
          <Link href="/trabajos" className="hover:text-accent">{t("nav.work")}</Link>
          <Link href="/horario" className="hover:text-accent">{t("nav.hours")}</Link>
          <Link href="/mis-citas" className="hover:text-accent">{t("nav.account")}</Link>
        </nav>
        <div className="flex items-center gap-2">
          <LangSwitch />
          <Link href="/reservar" className="press inline-flex min-h-11 items-center rounded-full bg-accent px-5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover">
            {t("nav.book")}
          </Link>
        </div>
      </div>
    </header>
  );
}
