"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { asset } from "@/lib/asset";

export function Logo3D() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      el.style.transform = `rotateY(${(window.scrollY * 0.6) % 360}deg)`;
      const bg = document.querySelector<HTMLElement>(".hero-bg");
      if (bg && window.scrollY < window.innerHeight) bg.style.translate = `0 ${Math.round(window.scrollY * 0.25)}px`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="mx-auto w-72 [perspective:900px] sm:w-96 md:w-[28rem]">
      <div ref={ref} className="logo-3d will-change-transform">
        <Image src={asset("/media/logo.png")} alt="Barber Shop Zakaria" width={1000} height={699} priority className="h-auto w-full drop-shadow-[0_18px_30px_rgba(0,0,0,0.55)]" />
      </div>
    </div>
  );
}
