"use client";

import type { ReactNode } from "react";

export const inputCls = "min-h-12 w-full rounded border border-line bg-card px-3 text-base text-fg";
export const labelCls = "text-sm font-semibold";
export const btn = "inline-flex min-h-12 items-center justify-center rounded-full px-5 text-sm font-semibold transition-colors disabled:opacity-50";
export const btnMain = `${btn} bg-accent text-on-accent hover:bg-accent-hover`;
export const btnLine = `${btn} border border-fg hover:bg-fg hover:text-bg`;
export const btnRed = `${btn} border border-danger text-danger hover:bg-danger hover:text-bg`;
export const card = "rounded border border-line bg-card";

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-fg/50 sm:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="rise flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-2xl bg-bg sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="flex size-11 items-center justify-center rounded-full hover:bg-surface">
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        <div className="space-y-4 overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className={labelCls}>{label}</span>
      {children}
    </label>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded border border-dashed border-line p-6 text-center text-muted">{children}</p>;
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return children ? <p role="alert" className="rounded border border-danger/40 bg-danger/5 px-3 py-2 text-sm font-medium text-danger">{children}</p> : null;
}
