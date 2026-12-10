import Image from "next/image";
import { asset } from "@/lib/asset";

const PHOTOS = [
  { src: "corte-06.jpg", alt: "Degradado medio con flequillo texturizado" },
  { src: "corte-05.jpg", alt: "Fade con línea marcada en la nuca" },
  { src: "corte-07.jpg", alt: "Corte clásico con barba perfilada" },
  { src: "corte-04.jpg", alt: "Rizado con degradado bajo" },
  { src: "corte-01.jpg", alt: "Peinado hacia atrás con degradado" },
  { src: "corte-03.jpg", alt: "Mechas con nuca en pico" },
  { src: "corte-09.jpg", alt: "Taper fade con peinado lateral" },
  { src: "corte-02.jpg", alt: "Corte con mechas y degradado" },
  { src: "corte-08.jpg", alt: "Media melena con taper" },
];

const VIDEOS = ["01", "02", "03", "04", "05", "06", "07"];

export function Gallery() {
  return (
    <div className="space-y-4">
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
        {PHOTOS.map((p) => (
          <li key={p.src} className="relative aspect-[3/4] overflow-hidden rounded bg-surface">
            <Image src={asset(`/media/trabajos/${p.src}`)} alt={p.alt} fill sizes="(min-width: 640px) 33vw, 50vw" className="object-cover transition-transform duration-500 hover:scale-[1.03]" />
          </li>
        ))}
      </ul>
      <ul className="no-scrollbar -mx-5 flex snap-x gap-2 overflow-x-auto px-5 sm:gap-3">
        {VIDEOS.map((n, i) => (
          <li key={n} className="w-40 shrink-0 snap-start sm:w-48">
            <video
              className="aspect-[9/16] w-full rounded bg-surface object-cover"
              controls
              muted
              loop
              playsInline
              preload="none"
              poster={asset(`/media/videos/video-${n}-poster.jpg`)}
              aria-label={`Vídeo de un corte, ${i + 1} de ${VIDEOS.length}`}
            >
              <source src={asset(`/media/videos/video-${n}.mp4`)} type="video/mp4" />
            </video>
          </li>
        ))}
      </ul>
    </div>
  );
}
