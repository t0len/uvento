"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export type HeroSlide = {
  id: string;
  href: string;
  title: string;
  subtitle: string;
  image: string | null;
  cta: string;
};

export function HeroCarousel({
  slides,
  imageAlt,
  previousLabel,
  nextLabel,
  titleClassName,
}: {
  slides: HeroSlide[];
  imageAlt: string;
  previousLabel: string;
  nextLabel: string;
  titleClassName: string;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;
  const current = slides[index] ?? slides[0];

  useEffect(() => {
    if (count < 2 || paused) return;
    const id = window.setInterval(() => {
      setIndex((value) => (value + 1) % count);
    }, 5000);
    return () => window.clearInterval(id);
  }, [count, paused, index]);

  if (!current) return null;

  function go(delta: number) {
    setIndex((value) => (value + delta + count) % count);
  }

  return (
    <div
      className="relative min-h-[260px] overflow-hidden rounded-[16px] shadow-[0_16px_50px_rgba(0,0,0,0.45)] sm:min-h-[300px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {slides.map((slide, slideIndex) =>
        slide.image ? (
          <img
            key={slide.id}
            src={slide.image}
            alt={slideIndex === index ? slide.title || imageAlt : ""}
            className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500"
            style={{ opacity: slideIndex === index ? 1 : 0 }}
          />
        ) : (
          <div
            key={slide.id}
            className="absolute inset-0 bg-[#1a1c1c] transition-opacity duration-500"
            style={{ opacity: slideIndex === index ? 1 : 0 }}
          >
            <span className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(207,255,4,0.18),transparent_62%)]" />
          </div>
        ),
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent from-50% to-black/75" />
      <div
        className={`${titleClassName} relative flex min-h-[260px] flex-col items-center justify-end px-4 pt-12 pb-6 text-center sm:min-h-[300px] sm:px-14 sm:pb-7`}
      >
        <h1 className="max-w-[20ch] text-2xl leading-tight sm:text-3xl lg:text-4xl">{current.title}</h1>
        {current.subtitle ? (
          <p className="mt-2 line-clamp-2 max-w-xl text-sm">{current.subtitle}</p>
        ) : null}
        <Link
          href={current.href}
          className="mt-4 inline-flex h-9 items-center rounded-[16px] border border-white px-4 text-sm uppercase hover:bg-white/10"
        >
          {current.cta}
        </Link>
        {count > 1 ? (
          <div className="mt-5 flex items-center gap-2">
            {slides.map((slide, slideIndex) => (
              <button
                key={slide.id}
                type="button"
                aria-label={slide.title}
                onClick={() => setIndex(slideIndex)}
                className="h-2 rounded-full"
                style={{
                  width: slideIndex === index ? 22 : 8,
                  background: slideIndex === index ? "#cfff04" : "rgba(255,255,255,0.55)",
                }}
              />
            ))}
          </div>
        ) : null}
      </div>
      {count > 1 ? (
        <>
          <button
            type="button"
            aria-label={previousLabel}
            onClick={() => go(-1)}
            className="absolute top-1/2 left-2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white hover:bg-black/70"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path d="M14.5 6.5 9 12l5.5 5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button
            type="button"
            aria-label={nextLabel}
            onClick={() => go(1)}
            className="absolute top-1/2 right-2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white hover:bg-black/70"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path d="M9.5 6.5 15 12l-5.5 5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </>
      ) : null}
    </div>
  );
}
