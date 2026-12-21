import React, { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { BinusSportLogo } from "@/components/BinusSportLogo";
import { LoginForm } from "@/components/LoginForm";

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-[#F8FAFC] lg:grid lg:grid-cols-2">
      {/* Desktop Left Panel (50%): Clean #FFFFFF Editorial Showcase with BINUS @Malang Sports Illustration */}
      <section className="hidden h-dvh flex-col justify-between border-r border-[#E2E8F0] bg-white px-10 py-8 lg:flex xl:px-14">
        {/* Top-Left: BINUS SPORT Vector Logo */}
        <div className="shrink-0">
          <Link href="/home" className="inline-flex items-center">
            <BinusSportLogo height={26} />
          </Link>
        </div>

        {/* Center: Full-Color 3:4 Campus Sports Editorial Illustration */}
        <div className="my-4 flex min-h-0 w-full flex-1 items-center justify-center bg-white">
          <div className="overflow-hidden rounded-2xl">
            <Image
              src="/images/login-campus-sports.webp"
              alt="BINUS @Malang students playing basketball, volleyball, badminton, and futsal at the Multipurpose Hall"
              width={900}
              height={1200}
              priority
              className="max-h-[58vh] w-auto max-w-full object-contain"
            />
          </div>
        </div>

        {/* Bottom-Left: Architectural Title & Subtitle */}
        <div className="max-w-md shrink-0 space-y-1.5">
          <h2 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            BINUS @Malang Multipurpose Hall
          </h2>
          <p className="text-sm leading-relaxed text-[#64748B]">
            Basketball, Futsal, Volleyball, and Badminton in one shared campus
            arena.
          </p>
        </div>
      </section>

      {/* Right Panel (50% Desktop unboxed / 100% Mobile M01 centered card) */}
      <section className="flex min-h-screen w-full items-center justify-center bg-[#F8FAFC] px-5 py-10 sm:px-8">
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
