import type { Metadata, Viewport } from "next";
import { I18nProvider } from "@/components/i18n/I18n";
import { asset } from "@/lib/asset";
import { site } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: `${site.name} · Barbería en Arganda del Rey`, template: `%s · ${site.name}` },
  description: "Peluquería y barbería en Arganda del Rey. Cortes, degradados, barba y diseño. Reserva tu cita online en menos de un minuto.",
  manifest: asset("/manifest.webmanifest"),
  icons: { icon: asset("/icons/icon-192.png"), apple: asset("/icons/apple-touch-icon.png") },
  appleWebApp: { capable: true, title: "Zakarias", statusBarStyle: "black-translucent" },
  openGraph: { title: site.name, locale: "es_ES", type: "website", images: [{ url: asset("/media/compartir.jpg"), width: 1200, height: 630, alt: "Barber Shop Zakaria" }], siteName: site.name, description: "Reserva tu cita en menos de un minuto." },
  twitter: { card: "summary_large_image", images: [asset("/media/compartir.jpg")] },
};

export const viewport: Viewport = { themeColor: "#0f1513", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-dvh antialiased">
        <I18nProvider>{children}</I18nProvider>
      </body>
    </html>
  );
}
