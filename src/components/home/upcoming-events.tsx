"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

export type LandingCard = {
  id: string;
  href: string;
  title: string;
  time: string;
  place: string;
  priceLabel: string;
  day: string;
  month: string;
  category: string;
  categorySlug: string;
};

const glows = [
  { src: "/landing/glow-green.svg", width: 583, height: 491, className: "-left-28 -top-16" },
  { src: "/landing/glow-blue.svg", width: 506, height: 388, className: "left-4 top-4" },
  { src: "/landing/glow-silver.svg", width: 483, height: 407, className: "left-8 -top-6" },
] as const;

function pillClass(slug: string) {
  if (slug === "party" || slug === "sport") return "bg-black text-[#cfff04]";
  if (slug === "conference") return "bg-white font-semibold text-[#012d6a]";
  return "bg-white text-black";
}

export function UpcomingEvents({
  title,
  viewAllLabel,
  emptyLabel,
  previousLabel,
  nextLabel,
  cards,
}: {
  title: string;
  viewAllLabel: string;
  emptyLabel: string;
  previousLabel: string;
  nextLabel: string;
  cards: LandingCard[];
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(true);

  function sync() {
    const el = scroller.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setAtStart(el.scrollLeft <= 4);
    setAtEnd(max <= 4 || el.scrollLeft >= max - 4);
  }

  useEffect(() => {
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, [cards.length]);

  function move(direction: number) {
    const el = scroller.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>("[data-card]");
    const delta = (card?.offsetWidth ?? el.clientWidth) + 16;
    el.scrollBy({ left: direction * delta, behavior: "smooth" });
  }

  return (
    <section className="mt-10">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <h2 className="whitespace-pre-line text-xl font-semibold leading-none sm:text-2xl">
          {title}
        </h2>
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label={previousLabel}
            disabled={atStart}
            onClick={() => move(-1)}
            className="disabled:opacity-35"
          >
            <img src="/landing/carousel-prev.svg" alt="" width={32} height={32} />
          </button>
          <button
            type="button"
            aria-label={nextLabel}
            disabled={atEnd}
            onClick={() => move(1)}
            className="disabled:opacity-35"
          >
            <img src="/landing/carousel-next.svg" alt="" width={32} height={32} />
          </button>
          <Link
            href="/events"
            className="inline-flex h-9 items-center rounded-[10px] border-2 border-[#cfff04] px-3 text-sm font-medium tracking-wide text-[#cfff04] uppercase hover:bg-[#cfff04]/10"
          >
            {viewAllLabel}
          </Link>
        </div>
      </div>

      {cards.length === 0 ? (
        <div className="rounded-[10px] border border-[#e9e9e9]/40 px-6 py-16 text-center text-white/60">
          {emptyLabel}
        </div>
      ) : (
        <div
          ref={scroller}
          onScroll={sync}
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {cards.map((card, index) => {
            const glow = glows[index % glows.length];
            return (
              <Link
                key={card.id}
                href={card.href}
                data-card
                className="relative block h-[210px] w-full shrink-0 snap-start overflow-hidden rounded-[10px] border border-[#e9e9e9] bg-[#101111] sm:w-[calc(50%-8px)] lg:w-[calc(33.333%-11px)]"
              >
                <img
                  src={glow.src}
                  alt=""
                  width={glow.width}
                  height={glow.height}
                  className={`pointer-events-none absolute max-w-none ${glow.className}`}
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent from-10% to-[#101111]/80" />
                <div className="relative flex h-full flex-col p-3.5">
                  <div className="flex items-start justify-between gap-3">
                    {card.category ? (
                      <span
                        className={`inline-flex h-6 items-center rounded-[8px] px-3 text-sm ${pillClass(card.categorySlug)}`}
                      >
                        {card.category}
                      </span>
                    ) : (
                      <span />
                    )}
                    {card.day ? (
                      <span className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-[5px] bg-black leading-none">
                        <span className="text-sm font-semibold">{card.day}</span>
                        <span className="mt-0.5 text-[11px] font-medium text-[#cfff04]">{card.month}</span>
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-auto">
                    <h3 className="truncate text-lg font-semibold">{card.title}</h3>
                    <p className="mt-1 truncate text-sm text-white/90">
                      {card.time}
                      {card.place ? <span className="ml-3">{card.place}</span> : null}
                    </p>
                    <div className="mt-2 flex items-end justify-between gap-3">
                      <p className="text-base font-semibold">{card.priceLabel}</p>
                      <span className="relative grid h-7 w-7 shrink-0 place-items-center">
                        <img src="/landing/arrow-button.svg" alt="" width={28} height={28} />
                        <img
                          src="/landing/arrow.svg"
                          alt=""
                          width={16}
                          height={12}
                          className="absolute -rotate-45"
                        />
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
