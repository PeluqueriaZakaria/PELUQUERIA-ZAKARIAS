"use client";

import { useEffect, useState } from "react";
import { site } from "@/lib/site";

type Review = { name: string; photo: string | null; profile: string | null; rating: number; text: string; when: string };
type Data = { rating: number | null; count: number | null; url: string; reviews: Review[] };

type PlaceReview = {
  rating?: number | null;
  text?: string | null;
  relativePublishTimeDescription?: string | null;
  authorAttribution?: { displayName?: string; photoURI?: string | null; uri?: string | null } | null;
};
type PlaceInstance = {
  rating?: number | null;
  userRatingCount?: number | null;
  googleMapsURI?: string | null;
  reviews?: PlaceReview[] | null;
  fetchFields: (o: { fields: string[] }) => Promise<unknown>;
};
type MapsWindow = Window & {
  __zkMapsReady?: () => void;
  google?: { maps: { importLibrary: (name: string) => Promise<{ Place: new (o: { id: string; requestedLanguage?: string }) => PlaceInstance }> } };
};

let loader: Promise<void> | null = null;

function loadMaps(key: string) {
  loader ??= new Promise<void>((resolve, reject) => {
    const w = window as MapsWindow;
    w.__zkMapsReady = () => resolve();
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&language=es&region=ES&loading=async&callback=__zkMapsReady`;
    s.async = true;
    s.onerror = () => reject(new Error("maps"));
    document.head.appendChild(s);
  });
  return loader;
}

function Stars({ n }: { n: number }) {
  return (
    <span className="flex gap-0.5" role="img" aria-label={`${n} de 5 estrellas`}>
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" className={i < Math.round(n) ? "fill-[#f5b301]" : "fill-line"}>
          <path d="M12 2l3 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.9 21l1.2-6.8-5-4.9 6.9-1z" />
        </svg>
      ))}
    </span>
  );
}

export function Reviews() {
  const [data, setData] = useState<Data | null>(null);

  useEffect(() => {
    if (!site.googleMapsKey) return;
    let alive = true;
    loadMaps(site.googleMapsKey)
      .then(async () => {
        const { Place } = await (window as MapsWindow).google!.maps.importLibrary("places");
        const place = new Place({ id: site.googlePlaceId, requestedLanguage: "es" });
        await place.fetchFields({ fields: ["rating", "userRatingCount", "googleMapsURI", "reviews"] });
        if (!alive) return;
        setData({
          rating: place.rating ?? null,
          count: place.userRatingCount ?? null,
          url: place.googleMapsURI ?? site.maps,
          reviews: (place.reviews ?? [])
            .filter((r) => r.text)
            .map((r) => ({
              name: r.authorAttribution?.displayName ?? "Cliente de Google",
              photo: r.authorAttribution?.photoURI ?? null,
              profile: r.authorAttribution?.uri ?? null,
              rating: r.rating ?? 5,
              text: r.text ?? "",
              when: r.relativePublishTimeDescription ?? "",
            })),
        });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  if (!data || data.reviews.length === 0) return null;

  return (
    <section className="mx-auto max-w-6xl space-y-8 px-5 py-16 md:py-24">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h2 className="text-3xl font-medium tracking-tight sm:text-4xl">Lo que dicen en Google</h2>
          {data.rating !== null && (
            <p className="flex items-center gap-2 text-muted">
              <span className="text-2xl font-semibold text-fg">{data.rating.toFixed(1).replace(".", ",")}</span>
              <Stars n={data.rating} />
              {data.count !== null && <span>{data.count} opiniones</span>}
            </p>
          )}
        </div>
        <a href={data.url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold underline underline-offset-4">Ver todas en Google Maps</a>
      </div>
      <ul className="no-scrollbar -mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
        {data.reviews.map((r, i) => (
          <li key={i} className="rise flex w-[82%] shrink-0 snap-start flex-col gap-4 rounded-xl border border-line bg-card p-5 md:w-auto" style={{ animationDelay: `${i * 80}ms` }}>
            <Stars n={r.rating} />
            <p className="flex-1 text-lg leading-snug">{r.text}</p>
            <div className="flex items-center gap-3">
              {r.photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={r.photo} alt="" width={44} height={44} referrerPolicy="no-referrer" className="size-11 rounded-full bg-surface object-cover" />
              ) : (
                <span className="flex size-11 items-center justify-center rounded-full bg-accent font-semibold text-on-accent" aria-hidden="true">{r.name.charAt(0)}</span>
              )}
              <span className="min-w-0">
                {r.profile ? (
                  <a href={r.profile} target="_blank" rel="noopener noreferrer" className="block truncate font-semibold underline-offset-4 hover:underline">{r.name}</a>
                ) : (
                  <span className="block truncate font-semibold">{r.name}</span>
                )}
                <span className="text-sm text-muted">{r.when}</span>
              </span>
            </div>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted">Opiniones publicadas en Google Maps.</p>
    </section>
  );
}
