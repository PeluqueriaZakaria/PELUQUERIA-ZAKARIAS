import type { Metadata, Viewport } from "next";
import { asset } from "@/lib/asset";
import { site } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: `${site.name} · Barbería en Arganda del Rey`, template: `%s · ${site.name}` },
  description: "Peluquería y barbería en Arganda del Rey. Cortes, degradados, barba y diseño. Reserva tu cita online en menos de un minuto.",
  openGraph: { title: site.name, locale: "es_ES", type: "website", images: [asset("/media/trabajos/corte-06.jpg")] },
};

export const viewport: Viewport = { themeColor: "#f1efea", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
