"use client";

import { useState, useTransition } from "react";
import { cancelBooking } from "@/lib/booking/api";

export function CancelButton({ code, token, onDone }: { code: string; token: string; onDone: () => void }) {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className="inline-flex min-h-13 items-center justify-center rounded-full border border-danger px-7 font-semibold text-danger transition-colors hover:bg-danger hover:text-bg">
        Cancelar cita
      </button>
    );
  }

  return (
    <div className="space-y-3 rounded border border-line bg-card p-4">
      <p className="font-semibold">¿Seguro que quieres cancelar la cita?</p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const res = await cancelBooking({ code, token });
              if (res.ok) onDone();
              else setError(res.error);
            })
          }
          className="inline-flex min-h-12 items-center justify-center rounded-full bg-danger px-6 font-semibold text-bg disabled:opacity-50"
        >
          {pending ? "Cancelando…" : "Sí, cancelar"}
        </button>
        <button type="button" onClick={() => setAsking(false)} className="inline-flex min-h-12 items-center justify-center rounded-full border border-fg px-6 font-semibold">
          No, mantenerla
        </button>
      </div>
      {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
    </div>
  );
}
