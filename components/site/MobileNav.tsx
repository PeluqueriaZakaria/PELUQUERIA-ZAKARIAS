"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/components/i18n/I18n";

const ICONS = {
  home: "M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z",
  book: "M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM12 13v4M10 15h4",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  pin: "M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  list: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  play: "M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM10 9l5 3-5 3z",
};

function Icon({ d }: { d: string }) {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

export function MobileNav() {
  const path = usePathname();
  const { t } = useI18n();
  const item = (active: boolean) => `flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] ${active ? "font-bold text-accent" : "font-medium text-muted"}`;
  return (
    <>
      {!path.startsWith("/horario") && (
        <Link href="/horario" aria-label={t("nav.hours")} className="press fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] end-3 z-40 flex size-12 items-center justify-center rounded-full bg-ink text-white shadow-lg shadow-ink/30 md:hidden">
          <Icon d={ICONS.pin} />
        </Link>
      )}
    <nav aria-label={t("nav.home")} className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <div className="grid grid-cols-5 items-end">
        <Link href="/" className={item(path === "/")} aria-current={path === "/" ? "page" : undefined}><Icon d={ICONS.home} />{t("nav.home")}</Link>
        <Link href="/servicios" className={item(path.startsWith("/servicios"))} aria-current={path.startsWith("/servicios") ? "page" : undefined}><Icon d={ICONS.list} />{t("nav.services")}</Link>
        <Link href="/reservar" className="flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-bold text-accent">
          <span className="-mt-6 flex size-14 items-center justify-center rounded-full bg-accent text-on-accent shadow-lg shadow-accent/30"><Icon d={ICONS.book} /></span>
          {t("nav.book")}
        </Link>
        <Link href="/trabajos" className={item(path.startsWith("/trabajos"))} aria-current={path.startsWith("/trabajos") ? "page" : undefined}><Icon d={ICONS.play} />{t("nav.work")}</Link>
        <Link href="/mis-citas" className={item(path.startsWith("/mis-citas"))} aria-current={path.startsWith("/mis-citas") ? "page" : undefined}><Icon d={ICONS.user} />{t("nav.account")}</Link>
      </div>
    </nav>
    </>
  );
}
