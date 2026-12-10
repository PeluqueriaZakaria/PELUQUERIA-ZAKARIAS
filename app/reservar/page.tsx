import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingEntry } from "@/components/booking/BookingEntry";

export const metadata: Metadata = { title: "Reservar cita" };

export default function ReservarPage() {
  return (
    <Suspense fallback={<div className="mx-auto min-h-dvh max-w-xl animate-pulse bg-card" aria-busy="true" />}>
      <BookingEntry />
    </Suspense>
  );
}
