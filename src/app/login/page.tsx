import React, { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { BinusSportLogo } from "@/components/BinusSportLogo";
import { LoginForm } from "@/components/LoginForm";

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-[#F8FAFC] lg:flex">
      {/* Desktop Left Panel (50%): Full-Bleed Edge-to-Edge BINUS @Malang Sports Illustration */}
      <section className="relative hidden min-h-screen overflow-hidden p-0 lg:block lg:w-1/2">
        <Image
          src="/images/login-campus-sports.webp"
          alt="BINUS @Malang students playing basketball, volleyball, badminton, and futsal at the Multipurpose Hall"
          fill
          priority
          sizes="50vw"
          className="h-full w-full object-cover object-center"
        />

        {/* Top-Left: Floating White Pill with BINUS SPORT Vector Logo */}
        <Link
          href="/home"
          className="absolute left-8 top-8 z-10 inline-flex items-center rounded-full bg-white/95 px-4 py-2 shadow-sm backdrop-blur-sm"
        >
          <BinusSportLogo height={24} />
        </Link>

        {/* Bottom Overlay Scrim with Architectural Title & Subtitle */}
        <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-transparent px-10 pb-10 pt-20">
          <div className="max-w-md">
            <h2 className="text-2xl font-bold tracking-tight text-white">
              BINUS @Malang Multipurpose Hall
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-200">
              Basketball, Futsal, Volleyball, and Badminton in one shared campus
              arena.
            </p>
          </div>
        </div>
      </section>

      {/* Right Panel (50% Desktop unboxed / 100% Mobile M01 centered card) */}
      <section className="flex min-h-screen w-full items-center justify-center bg-[#F8FAFC] px-5 py-10 sm:px-8 lg:w-1/2">
        <Suspense
          fallback={
            <div className="h-[420px] w-full max-w-[400px] animate-pulse rounded-3xl bg-white/70" />
          }
        >
          <LoginForm />
        </Suspense>
      </section>
    </main>
  );
}
