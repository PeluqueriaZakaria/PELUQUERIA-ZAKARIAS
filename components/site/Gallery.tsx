import Image from "next/image";
import { asset } from "@/lib/asset";

const PHOTOS = [
  { src: "corte-06.jpg", alt: "Degradado medio con flequillo texturizado" },
  { src: "corte-05.jpg", alt: "Fade con línea marcada en la nuca" },
  { src: "corte-07.jpg", alt: "Corte clásico con barba perfilada" },
  { src: "corte-04.jpg", alt: "Rizado con degradado bajo" },
  { src: "corte-03.jpg", alt: "Mechas con nuca en pico" },
  { src: "corte-09.jpg", alt: "Taper fade con peinado lateral" },
  { src: "corte-02.jpg", alt: "Corte con mechas y degradado" },
];

export function Gallery() {
  return (
    <div>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
        {PHOTOS.map((p) => (
          <li key={p.src} className="relative aspect-[3/4] overflow-hidden rounded-xl bg-surface">
            <Image src={asset(`/media/trabajos/${p.src}`)} alt={p.alt} fill sizes="(min-width: 640px) 33vw, 50vw" className="object-cover transition-transform duration-500 hover:scale-[1.03]" />
          </li>
        ))}
      </ul>
    </div>
  );
}
