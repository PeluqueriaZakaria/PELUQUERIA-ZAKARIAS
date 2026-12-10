import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { T } from "@/components/i18n/I18n";
import { BookingDetail } from "@/components/booking/BookingDetail";

export const metadata: Metadata = { title: "Tu reserva", robots: { index: false, follow: false } };

export default function ReservaPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col gap-6 px-5 py-12">
      <Suspense fallback={<div className="h-80 animate-pulse rounded bg-surface" aria-busy="true" />}>
        <BookingDetail />
      </Suspense>
      <Link href="/" className="text-sm font-semibold underline underline-offset-4"><T k="cta.back_home" /></Link>
    </main>
  );
}
