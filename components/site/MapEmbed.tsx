import { site } from "@/lib/site";

const SRC = `https://www.google.com/maps?q=${encodeURIComponent(`Barber Shop Zakaria, ${site.street}, ${site.city}`)}&z=17&output=embed`;

export function MapEmbed() {
  return <iframe title={`Mapa de ${site.name}`} src={SRC} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen className="h-80 w-full rounded-xl border border-line bg-surface" />;
}
