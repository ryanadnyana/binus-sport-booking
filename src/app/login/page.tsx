import React, { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth";
import { BinusSportLogo } from "@/components/BinusSportLogo";
import { LoginForm } from "@/components/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const session = await getServerSession();
  if (session) {
    redirect(session.role === "ADMIN" ? "/admin" : "/home");
  }

  return (
    <main className="flex min-h-screen flex-col bg-[#F8FAFC] lg:h-screen lg:flex-row lg:overflow-hidden">
      {/* Desktop Left Panel: Intrinsic 100vh Aspect-Ratio BINUS @Malang Sports Illustration (Zero Crop / Zero Zoom) */}
      <section className="relative hidden select-none overflow-hidden bg-white lg:block lg:h-screen lg:w-auto lg:shrink-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/login-campus-sports.webp"
          alt="BINUS @Malang students playing basketball, volleyball, badminton, and futsal at the Multipurpose Hall"
          className="block h-screen w-auto max-w-none"
        />

        {/* Top-Left: Floating White Pill with BINUS SPORT Vector Logo */}
        <Link
          href="/home"
          className="absolute left-6 top-6 z-10 inline-flex items-center rounded-full bg-white/95 px-4 py-2 shadow-sm backdrop-blur-sm"
        >
          <BinusSportLogo height={24} />
        </Link>

        {/* Bottom Overlay Scrim with Architectural Title & Subtitle */}
        <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent px-8 pb-8 pt-16">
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

      {/* Right Panel: Remaining Viewport Width (flex-1) */}
      <section className="flex min-h-screen flex-1 items-center justify-center bg-[#F8FAFC] px-6 py-10 sm:px-12">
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
