"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarDays,
  Home,
  LogIn,
  LogOut,
  MapPin,
  ShieldCheck,
  User,
  UserPlus,
} from "lucide-react";
import { BinusSportLogo } from "@/components/BinusSportLogo";
import type { SessionUser } from "@/lib/auth";

interface NavbarProps {
  session: SessionUser | null;
  centerSlot?: React.ReactNode;
  hideMobileBookCta?: boolean;
}

export function Navbar({
  session,
  centerSlot,
  hideMobileBookCta = false,
}: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const isHome = pathname === "/home";
  const isBooking = pathname.startsWith("/booking");
  const isHistory = pathname.startsWith("/history");
  const isProfile = pathname.startsWith("/profile");
  const isAdmin = pathname.startsWith("/admin");
  const isAdminRole = session?.role === "ADMIN";

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <>
      {/* Desktop & Tablet Floating Top Navbar */}
      <header className="sticky top-0 z-30 w-full bg-[#F8FAFC]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-8">
          {/* Left: BINUS SPORT Vector Logo */}
          <Link
            href={isAdminRole ? "/admin" : "/home"}
            prefetch={true}
            className="inline-flex h-12 shrink-0 items-center rounded-full border border-[#E2E8F0] bg-white px-5 shadow-[0_6px_20px_rgba(15,23,42,0.06)] transition-shadow hover:shadow-[0_8px_24px_rgba(15,23,42,0.09)]"
          >
            <BinusSportLogo height={22} />
          </Link>

          {/* Optional Center Step Pill (e.g. Booking 2-Step Indicator) */}
          {centerSlot ? (
            <div className="hidden lg:flex">{centerSlot}</div>
          ) : null}

          {/* Right: Role-Aware Primary Navigation Pill */}
          <nav
            aria-label="Primary Navigation"
            className="hidden h-12 items-center gap-2 rounded-full border border-[#E2E8F0] bg-white px-3 shadow-[0_6px_20px_rgba(15,23,42,0.06)] md:inline-flex"
          >
            {isAdminRole ? (
              <>
                <Link
                  href="/admin"
                  prefetch={true}
                  className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${
                    isAdmin
                      ? "bg-[#F1F5F9] font-bold text-[#0F172A]"
                      : "font-medium text-[#64748B] hover:text-[#0F172A]"
                  }`}
                >
                  Admin
                </Link>
                <Link
                  href="/profile"
                  prefetch={true}
                  className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${
                    isProfile
                      ? "bg-[#F1F5F9] font-bold text-[#0F172A]"
                      : "font-medium text-[#64748B] hover:text-[#0F172A]"
                  }`}
                >
                  Profile
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#475569] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </>
            ) : session ? (
              <>
                <Link
                  href="/home"
                  prefetch={true}
                  className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${
                    isHome
                      ? "bg-[#F1F5F9] font-bold text-[#0F172A]"
                      : "font-medium text-[#64748B] hover:text-[#0F172A]"
                  }`}
                >
                  Home
                </Link>
                <Link
                  href="/booking"
                  prefetch={true}
                  className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${
                    isBooking
                      ? "bg-[#F1F5F9] font-bold text-[#0F172A]"
                      : "font-medium text-[#64748B] hover:text-[#0F172A]"
                  }`}
                >
                  Book Court
                </Link>
                <Link
                  href="/history"
                  prefetch={true}
                  className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${
                    isHistory
                      ? "bg-[#F1F5F9] font-bold text-[#0F172A]"
                      : "font-medium text-[#64748B] hover:text-[#0F172A]"
                  }`}
                >
                  My Bookings
                </Link>
                <Link
                  href="/profile"
                  prefetch={true}
                  className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${
                    isProfile
                      ? "bg-[#F1F5F9] font-bold text-[#0F172A]"
                      : "font-medium text-[#64748B] hover:text-[#0F172A]"
                  }`}
                >
                  Profile
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/home"
                  prefetch={true}
                  className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${
                    isHome
                      ? "bg-[#F1F5F9] font-bold text-[#0F172A]"
                      : "font-medium text-[#64748B] hover:text-[#0F172A]"
                  }`}
                >
                  Home
                </Link>
                <Link
                  href="/login"
                  prefetch={true}
                  className="rounded-full border border-[#0091D7]/35 bg-[#F0F9FF] px-4 py-1.5 text-sm font-semibold text-[#0091D7] transition-colors hover:bg-[#0091D7] hover:text-white"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  prefetch={true}
                  className="rounded-full bg-[#0091D7] px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-[#0077B3]"
                >
                  Register
                </Link>
              </>
            )}
          </nav>

          {/* Mobile Top-Right Quick CTA */}
          <div className="flex items-center gap-2 md:hidden">
            {!session ? (
              <>
                <Link
                  href="/login"
                  className="inline-flex h-9 items-center rounded-full border border-[#0091D7]/35 bg-[#F0F9FF] px-3.5 text-xs font-semibold text-[#0091D7]"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="inline-flex h-9 items-center rounded-full bg-[#0091D7] px-3.5 text-xs font-semibold text-white"
                >
                  Register
                </Link>
              </>
            ) : !isAdminRole && !hideMobileBookCta ? (
              <Link
                href="/booking"
                className="inline-flex h-10 items-center rounded-full bg-[#0091D7] px-4 text-xs font-semibold text-white shadow-sm"
              >
                + Book Court
              </Link>
            ) : null}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      {isAdminRole ? (
        <nav
          aria-label="Mobile Admin Navigation"
          className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t border-[#E2E8F0] bg-white/95 px-2 pb-2 pt-1.5 backdrop-blur-md md:hidden"
        >
          <Link
            href="/admin"
            className={`flex flex-col items-center gap-1 py-1 text-[11px] ${
              isAdmin ? "font-semibold text-[#0091D7]" : "text-[#64748B]"
            }`}
          >
            <span
              className={`h-0.5 w-6 rounded-full ${
                isAdmin ? "bg-[#0091D7]" : "bg-transparent"
              }`}
            />
            <ShieldCheck className="h-4 w-4" />
            <span>Admin</span>
          </Link>

          <Link
            href="/profile"
            className={`flex flex-col items-center gap-1 py-1 text-[11px] ${
              isProfile ? "font-semibold text-[#0091D7]" : "text-[#64748B]"
            }`}
          >
            <span
              className={`h-0.5 w-6 rounded-full ${
                isProfile ? "bg-[#0091D7]" : "bg-transparent"
              }`}
            />
            <User className="h-4 w-4" />
            <span>Profile</span>
          </Link>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="flex cursor-pointer flex-col items-center gap-1 py-1 text-[11px] text-[#64748B] hover:text-red-600 disabled:opacity-50"
          >
            <span className="h-0.5 w-6 rounded-full bg-transparent" />
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </nav>
      ) : session ? (
        <nav
          aria-label="Mobile Bottom Navigation"
          className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-[#E2E8F0] bg-white/95 px-2 pb-2 pt-1.5 backdrop-blur-md md:hidden"
        >
          <Link
            href="/home"
            className={`flex flex-col items-center gap-1 py-1 text-[11px] ${
              isHome ? "font-semibold text-[#0091D7]" : "text-[#64748B]"
            }`}
          >
            <span
              className={`h-0.5 w-6 rounded-full ${
                isHome ? "bg-[#0091D7]" : "bg-transparent"
              }`}
            />
            <Home className="h-4 w-4" />
            <span>Home</span>
          </Link>

          <Link
            href="/booking"
            className={`flex flex-col items-center gap-1 py-1 text-[11px] ${
              isBooking ? "font-semibold text-[#0091D7]" : "text-[#64748B]"
            }`}
          >
            <span
              className={`h-0.5 w-6 rounded-full ${
                isBooking ? "bg-[#0091D7]" : "bg-transparent"
              }`}
            />
            <MapPin className="h-4 w-4" />
            <span>Book Court</span>
          </Link>

          <Link
            href="/history"
            className={`flex flex-col items-center gap-1 py-1 text-[11px] ${
              isHistory ? "font-semibold text-[#0091D7]" : "text-[#64748B]"
            }`}
          >
            <span
              className={`h-0.5 w-6 rounded-full ${
                isHistory ? "bg-[#0091D7]" : "bg-transparent"
              }`}
            />
            <CalendarDays className="h-4 w-4" />
            <span>My Bookings</span>
          </Link>

          <Link
            href="/profile"
            className={`flex flex-col items-center gap-1 py-1 text-[11px] ${
              isProfile ? "font-semibold text-[#0091D7]" : "text-[#64748B]"
            }`}
          >
            <span
              className={`h-0.5 w-6 rounded-full ${
                isProfile ? "bg-[#0091D7]" : "bg-transparent"
              }`}
            />
            <User className="h-4 w-4" />
            <span>Profile</span>
          </Link>
        </nav>
      ) : (
        <nav
          aria-label="Mobile Guest Navigation"
          className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t border-[#E2E8F0] bg-white/95 px-2 pb-2 pt-1.5 backdrop-blur-md md:hidden"
        >
          <Link
            href="/home"
            className={`flex flex-col items-center gap-1 py-1 text-[11px] ${
              isHome ? "font-semibold text-[#0091D7]" : "text-[#64748B]"
            }`}
          >
            <span
              className={`h-0.5 w-6 rounded-full ${
                isHome ? "bg-[#0091D7]" : "bg-transparent"
              }`}
            />
            <Home className="h-4 w-4" />
            <span>Home</span>
          </Link>

          <Link
            href="/login"
            className="flex flex-col items-center gap-1 py-1 text-[11px] font-semibold text-[#0091D7]"
          >
            <span className="h-0.5 w-6 rounded-full bg-transparent" />
            <LogIn className="h-4 w-4" />
            <span>Sign In</span>
          </Link>

          <Link
            href="/register"
            className="flex flex-col items-center gap-1 py-1 text-[11px] text-[#64748B]"
          >
            <span className="h-0.5 w-6 rounded-full bg-transparent" />
            <UserPlus className="h-4 w-4" />
            <span>Register</span>
          </Link>
        </nav>
      )}
    </>
  );
}
