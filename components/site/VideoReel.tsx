"use client";

import { useEffect, useRef } from "react";
import { asset } from "@/lib/asset";

const VIDEOS = ["03", "04", "01", "05", "06", "07", "02"];

export function VideoReel() {
  const ref = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const vids = Array.from(ref.current?.querySelectorAll("video") ?? []);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const v = e.target as HTMLVideoElement;
          if (e.isIntersecting && !still) v.play().catch(() => {});
          else v.pause();
        }
      },
      { threshold: 0.6 },
    );
    vids.forEach((v) => io.observe(v));
    return () => io.disconnect();
  }, []);

  return (
    <ul ref={ref} className="no-scrollbar -mx-5 flex snap-x gap-2.5 overflow-x-auto px-5 sm:gap-3">
      {VIDEOS.map((n, i) => (
        <li key={n} className="w-44 shrink-0 snap-start overflow-hidden rounded-xl sm:w-56">
          <video className="aspect-[9/16] w-full bg-surface object-cover" muted loop playsInline preload="none" controlsList="nodownload noremoteplayback" disablePictureInPicture disableRemotePlayback onContextMenu={(e) => e.preventDefault()} onClick={(e) => (e.currentTarget.paused ? e.currentTarget.play().catch(() => {}) : e.currentTarget.pause())} poster={asset(`/media/videos/video-${n}-poster.jpg`)} aria-label={`Vídeo de un corte, ${i + 1} de ${VIDEOS.length}`}>
            <source src={asset(`/media/videos/video-${n}.mp4`)} type="video/mp4" />
          </video>
        </li>
      ))}
    </ul>
  );
}
