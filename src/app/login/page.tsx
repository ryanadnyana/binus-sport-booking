import React, { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { BinusSportLogo } from "@/components/BinusSportLogo";
import { LoginForm } from "@/components/LoginForm";

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-[#F8FAFC] lg:grid lg:grid-cols-2">
      {/* Desktop Left Panel (50%): Clean #FFFFFF Editorial Showcase with render_login_diagonal */}
      <section className="hidden min-h-screen flex-col justify-between border-r border-[#E2E8F0] bg-white px-10 py-9 lg:flex xl:px-14">
        {/* Top-Left: BINUS SPORT Vector Logo */}
        <div>
          <Link href="/home" className="inline-flex items-center">
            <BinusSportLogo height={26} />
          </Link>
        </div>

        {/* Center: Seamless Pure #FFFFFF 3D Diagonal Hall Render */}
        <div className="my-8 flex w-full items-center justify-center bg-white">
          <Image
            src="/images/render_login_diagonal.png"
            alt="BINUS @Malang Multipurpose Hall 3D Perspective"
            width={1200}
            height={800}
            priority
            className="max-h-[430px] w-full object-contain mix-blend-multiply"
          />
        </div>

        {/* Bottom-Left: Architectural Title & Subtitle */}
        <div className="max-w-md space-y-1.5">
          <h2 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            BINUS @Malang Multipurpose Hall
          </h2>
          <p className="text-sm leading-relaxed text-[#64748B]">
            Basketball, Futsal, Volleyball, and Badminton all in one shared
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
