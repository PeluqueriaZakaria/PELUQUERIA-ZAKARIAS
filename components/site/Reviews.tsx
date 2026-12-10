import { T } from "@/components/i18n/I18n";
import { Reveal } from "@/components/site/Reveal";
import { site } from "@/lib/site";

const REVIEWS = [
  "Excelente peluquero, muy profesional y atento.",
  "Buena mano, corta el pelo muy bien 👏",
  "La verdad es que es muy bueno, te tratan muy bien.",
  "Súper bien.",
];

function Stars() {
  return (
    <span className="flex gap-0.5" role="img" aria-label="5 de 5 estrellas">
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" className="fill-[#f5b301]">
          <path d="M12 2l3 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.9 21l1.2-6.8-5-4.9 6.9-1z" />
        </svg>
      ))}
    </span>
  );
}

export function Reviews() {
  return (
    <section className="mx-auto max-w-6xl space-y-8 px-5 py-16 md:py-24">
      <Reveal className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h2 className="text-3xl font-medium tracking-tight sm:text-4xl"><T k="reviews.title" /></h2>
          <p className="flex items-center gap-2 text-muted">
            <span className="text-2xl font-semibold text-fg">5,0</span>
            <Stars />
            <span><T k="reviews.count" /></span>
          </p>
        </div>
        <a href={site.maps} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold underline underline-offset-4"><T k="reviews.see" /></a>
      </Reveal>
      <ul className="no-scrollbar -mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-4 md:overflow-visible md:px-0">
        {REVIEWS.map((text, i) => (
          <li key={text} className="w-[78%] shrink-0 snap-start md:w-auto">
            <Reveal delay={i * 90} className="flex h-full flex-col gap-4 rounded-xl border border-line bg-card p-5">
              <Stars />
              <p className="text-xl leading-snug" lang="es" dir="ltr">{text}</p>
            </Reveal>
          </li>
        ))}
      </ul>
      <a href={site.maps} target="_blank" rel="noopener noreferrer" className="press inline-flex min-h-13 w-full items-center justify-center rounded-full border border-fg px-7 font-semibold md:w-auto"><T k="reviews.leave" /></a>
    </section>
  );
}
