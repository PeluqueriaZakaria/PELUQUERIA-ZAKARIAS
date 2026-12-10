"use client";

import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { setLocale } from "@/lib/format";
import { dict, type Key, type Lang, LANGS } from "@/lib/i18n/dict";

type Vars = Record<string, string | number>;
type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: Key, vars?: Vars) => string };

const STORE = "zk-lang";
const I18nCtx = createContext<Ctx>({ lang: "es", setLang: () => {}, t: (k) => dict.es[k] });

function fill(s: string, vars?: Vars) {
  return vars ? s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? "")) : s;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setState] = useState<Lang>("es");
  const fixed = usePathname().includes("/gestion-");

  const apply = useCallback((l: Lang, save: boolean) => {
    setLocale(l);
    document.documentElement.lang = l;
    document.documentElement.dir = l === "ar" ? "rtl" : "ltr";
    if (save) {
      try {
        localStorage.setItem(STORE, l);
      } catch {}
    }
    setState(l);
  }, []);

  useEffect(() => {
    if (fixed) return;
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(STORE);
    } catch {}
    const guess = saved ?? navigator.language.slice(0, 2).toLowerCase();
    const found = LANGS.find((x) => x.code === guess)?.code;
    if (found && found !== "es") {
      const id = setTimeout(() => apply(found, false), 0);
      return () => clearTimeout(id);
    }
  }, [apply, fixed]);

  const value = useMemo<Ctx>(() => ({ lang, setLang: (l) => apply(l, true), t: (k, vars) => fill(dict[lang][k] ?? dict.es[k] ?? k, vars) }), [lang, apply]);

  return (
    <I18nCtx.Provider value={value}>
      <div key={lang}>{children}</div>
    </I18nCtx.Provider>
  );
}

export function useI18n() {
  return useContext(I18nCtx);
}

export function T({ k, vars }: { k: Key; vars?: Vars }) {
  return <>{useI18n().t(k, vars)}</>;
}

export function LangSwitch({ className = "" }: { className?: string }) {
  const { lang, setLang, t } = useI18n();
  return (
    <select aria-label={t("nav.language")} value={lang} onChange={(e) => setLang(e.target.value as Lang)} className={`min-h-11 rounded-full border border-line bg-card px-3 text-sm font-semibold text-fg ${className}`}>
      {LANGS.map((l) => (
        <option key={l.code} value={l.code}>{l.label}</option>
      ))}
    </select>
  );
}
