"use client";

import React, { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

const FALLBACK_SLIDES = [
  {
    src: "/images/events/1.JPG",
    title: "BINUS @Malang Multipurpose Hall",
    subtitle: "Campus Basketball & Varsity Competitions",
  },
  {
    src: "/images/events/2.JPG",
    title: "Shared Indoor Futsal Arena",
    subtitle: "Student Organization & Friendly Matches",
  },
  {
    src: "/images/events/3.JPG",
    title: "Volleyball & Badminton Courts",
    subtitle: "Open Sessions Every Day · 06:00 – 19:00",
  },
];

interface EventSlideshowProps {
  images: string[];
}

export function EventSlideshow({ images }: EventSlideshowProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const slides =
    images.length > 0
      ? images.map((src, idx) => ({
          src,
          title:
            FALLBACK_SLIDES[idx % FALLBACK_SLIDES.length]?.title ??
            "BINUS @Malang Multipurpose Hall",
          subtitle:
            FALLBACK_SLIDES[idx % FALLBACK_SLIDES.length]?.subtitle ??
            "Campus Sports Facility & Community Sessions",
        }))
      : FALLBACK_SLIDES;

  useGSAP(
    () => {
      if (slides.length <= 1) return;
      const interval = setInterval(() => {
        setActiveIndex((prev) => (prev + 1) % slides.length);
      }, 4800);
      return () => clearInterval(interval);
    },
    { scope: containerRef, dependencies: [slides.length] }
  );

  useGSAP(
    () => {
      const slideEls = containerRef.current?.querySelectorAll("[data-slide]");
      if (!slideEls) return;
      slideEls.forEach((el, idx) => {
        gsap.to(el, {
          opacity: idx === activeIndex ? 1 : 0,
          scale: idx === activeIndex ? 1 : 1.04,
          duration: 1.0,
          ease: "power2.out",
        });
      });
    },
    { scope: containerRef, dependencies: [activeIndex] }
  );

  const current = slides[activeIndex] ?? slides[0];

  return (
    <div
      ref={containerRef}
      className="relative hidden h-full w-full overflow-hidden rounded-3xl border border-[#E2E8F0] bg-[#0F172A] shadow-xl lg:block"
    >
      {slides.map((slide, idx) => (
        <div
          key={slide.src}
          data-slide={idx}
          className="absolute inset-0 h-full w-full"
          style={{ opacity: idx === 0 ? 1 : 0 }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={slide.src}
            alt={slide.title}
            className="h-full w-full object-cover"
          />
        </div>
      ))}

      {/* Subtle Editorial Readability Scrim */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F172A]/85 via-[#0F172A]/25 to-[#0F172A]/15" />

      {/* Top Campus Pill */}
      <div className="absolute left-6 top-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
        <span className="h-2 w-2 rounded-full bg-[#F8B133]" />
        BINUS University @Malang
      </div>

      {/* Bottom Editorial Caption & Progress Dots */}
      <div className="absolute bottom-7 left-7 right-7 flex items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-lg font-bold tracking-tight text-white">
            {current.title}
          </p>
          <p className="text-sm text-slate-200">{current.subtitle}</p>
        </div>

        <div className="flex items-center gap-1.5">
          {slides.map((s, idx) => (
            <button
              key={s.src}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`View slide ${idx + 1}`}
              className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 ${
                idx === activeIndex
                  ? "w-6 bg-[#F8B133]"
                  : "w-1.5 bg-white/45 hover:bg-white/75"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
