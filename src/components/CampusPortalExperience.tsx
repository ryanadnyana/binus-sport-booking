"use client";

import React, { useRef } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowDown, ArrowRight } from "lucide-react";
import { BinusSportLogo } from "@/components/BinusSportLogo";
import type { PortalCameraState } from "@/components/CampusPortalScene";
import type { SessionUser } from "@/lib/auth";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const CampusPortalScene = dynamic(
  () =>
    import("@/components/CampusPortalScene").then(
      (mod) => mod.CampusPortalScene
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#DCEAF6]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#0091D7] border-t-transparent" />
          <p className="text-sm font-medium text-[#475569]">
            Loading BINUS @Malang 3D Campus...
          </p>
        </div>
      </div>
    ),
  }
);

interface CampusPortalExperienceProps {
  session: SessionUser | null;
}

export function CampusPortalExperience({
  session,
}: CampusPortalExperienceProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const bloomOverlayRef = useRef<HTMLDivElement | null>(null);
  const scrollCueRef = useRef<HTMLDivElement | null>(null);
  const hasNavigatedRef = useRef(false);

  // Strict X = 0 dead-center initial camera state matching ./3d/GSAP_Portal_Specification.md
  const cameraState = useRef<PortalCameraState>({
    camX: 0.0,
    camY: 13.5,
    camZ: 72.0,
    lookX: 0.0,
    lookY: 10.5,
    lookZ: -4.0,
    fov: 38,
  });

  function enterSportsHub() {
    if (hasNavigatedRef.current) return;
    hasNavigatedRef.current = true;
    try {
      sessionStorage.setItem("binus_portal_seen", "1");
    } catch {
      // ignore storage errors
    }
    router.push("/home");
  }

  useGSAP(
    () => {
      if (!containerRef.current) return;

      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      if (prefersReducedMotion) {
        return;
      }

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: containerRef.current,
          start: "top top",
          end: "+=220%",
          scrub: 1.2,
          pin: true,
          anticipatePin: 1,
          onUpdate: (self) => {
            if (self.progress >= 0.96 && !hasNavigatedRef.current) {
              enterSportsHub();
            }
          },
        },
      });

      // Fade out bottom scroll cue early
      tl.to(
        scrollCueRef.current,
        { opacity: 0, y: 16, duration: 0.14, ease: "power1.out" },
        0
      );

      // 0% → 38%: Dead-center X=0 elevated campus overview straight toward roundabout
      tl.to(
        cameraState.current,
        {
          camX: 0.0,
          camY: 6.2,
          camZ: 28.0,
          lookX: 0.0,
          lookY: 4.8,
          lookZ: -6.0,
          fov: 42,
          duration: 0.38,
          ease: "power1.inOut",
        },
        0
      );

      // 38% → 70%: Straight-line X=0 dolly under silver canopy & up the 4 stone steps
      tl.to(
        cameraState.current,
        {
          camX: 0.0,
          camY: 3.1,
          camZ: 14.2,
          lookX: 0.0,
          lookY: 4.15,
          lookZ: -11.2,
          fov: 48,
          duration: 0.32,
          ease: "power2.inOut",
        },
        0.38
      );

      // 70% → 92%: Accelerate dead-center into Portal_Light_Core + full-screen #F8FAFC bloom
      tl.to(
        cameraState.current,
        {
          camX: 0.0,
          camY: 3.6,
          camZ: -4.5,
          lookX: 0.0,
          lookY: 4.1,
          lookZ: -11.8,
          fov: 52,
          duration: 0.22,
          ease: "power3.in",
        },
        0.7
      ).to(
        bloomOverlayRef.current,
        {
          opacity: 1,
          duration: 0.22,
          ease: "power2.in",
        },
        0.7
      );

      // 92% → 100%: Hold pure daylight white crossfade into /home
      tl.to(bloomOverlayRef.current, { opacity: 1, duration: 0.08 }, 0.92);
    },
    { scope: containerRef }
  );

  return (
    <div ref={containerRef} className="relative h-screen w-full overflow-hidden">
      {/* Full-Bleed 3D BINUS @Malang Campus Scene */}
      <div className="absolute inset-0 h-full w-full">
        <CampusPortalScene cameraState={cameraState} />
      </div>

      {/* Subtle Bottom Scrim for Scroll Pill Legibility */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#0F172A]/45 via-[#0F172A]/15 to-transparent" />

      {/* Minimal Floating Top Header */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between px-4 py-5 sm:px-8 sm:py-7">
        <div className="pointer-events-auto inline-flex h-12 items-center rounded-full border border-[#E2E8F0] bg-white/95 px-5 shadow-[0_6px_20px_rgba(15,23,42,0.08)] backdrop-blur-md">
          <BinusSportLogo height={22} />
        </div>

        <div className="pointer-events-auto inline-flex h-12 items-center gap-3 rounded-full border border-[#E2E8F0] bg-white/95 pl-5 pr-2.5 shadow-[0_6px_20px_rgba(15,23,42,0.08)] backdrop-blur-md">
          <button
            type="button"
            onClick={enterSportsHub}
            className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#475569] transition-colors hover:text-[#0F172A] sm:text-sm"
          >
            <span className="md:hidden">Skip</span>
            <span className="hidden md:inline-flex md:items-center md:gap-1">
              Skip Intro
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </button>

          {session ? (
            <Link
              href={session.role === "ADMIN" ? "/admin" : "/home"}
              className="inline-flex h-8 items-center rounded-full bg-[#0091D7] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0077B3] sm:text-sm"
            >
              Dashboard
            </Link>
          ) : (
            <Link
              href="/login"
              className="inline-flex h-8 items-center rounded-full bg-[#0091D7] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0077B3] sm:text-sm"
            >
              Sign In
            </Link>
          )}
        </div>
      </header>

      {/* Bottom Scroll Cue Pill */}
      <div
        ref={scrollCueRef}
        className="pointer-events-none fixed inset-x-0 bottom-8 z-20 flex justify-center px-4"
      >
        <div className="inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-white/95 px-6 py-3 text-xs font-semibold text-[#0F172A] shadow-[0_10px_28px_rgba(15,23,42,0.16)] backdrop-blur-md sm:text-sm">
          <span>Scroll to Enter BINUS @Malang Sports Hub</span>
          <ArrowDown className="h-4 w-4 animate-bounce text-[#0091D7]" />
        </div>
      </div>

      {/* Full-Screen Radial #F8FAFC Daylight Bloom Overlay (70% → 100% Scroll) */}
      <div
        ref={bloomOverlayRef}
        className="pointer-events-none fixed inset-0 z-40 opacity-0"
        style={{
          background:
            "radial-gradient(circle at 50% 52%, #FFFFFF 0%, #F8FAFC 62%, #F8FAFC 100%)",
        }}
      />
    </div>
  );
}
