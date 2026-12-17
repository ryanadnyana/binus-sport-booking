"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { BinusSportLogo } from "@/components/BinusSportLogo";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode =
    searchParams.get("mode") === "admin" ? "admin" : "user";
  const redirectTarget = searchParams.get("redirect") || "";

  const [mode, setMode] = useState<"user" | "admin">(initialMode);
  const [binusId, setBinusId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ binusId, password, mode }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Sign in failed. Please check your credentials.");
        setLoading(false);
        return;
      }

      const target =
        redirectTarget ||
        (data.user?.role === "ADMIN" ? "/admin" : "/home");
      router.push(target);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="flex w-full max-w-[400px] flex-col">
      <Link
        href="/home"
        className="mb-6 inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-[#64748B] transition-colors hover:text-[#0F172A]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Sports Hub
      </Link>

      {/* Mobile (< lg): Clean white card (M01) | Desktop (lg+): Open, unboxed form */}
      <div className="rounded-3xl border border-[#E2E8F0] bg-white p-7 shadow-[0_12px_36px_rgba(15,23,42,0.06)] lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
        {/* Mobile-only logo inside M01 card */}
        <div className="mb-6 flex items-center justify-between lg:hidden">
          <BinusSportLogo height={24} />
          {mode === "admin" && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#64748B]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#0091D7]" />
              Admin
            </span>
          )}
        </div>

        {/* Desktop Admin Label */}
        {mode === "admin" && (
          <div className="mb-2 hidden lg:block">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#0091D7]" />
              Facility Administrator
            </span>
          </div>
        )}

        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] lg:text-3xl">
          {mode === "admin" ? "Admin Sign in" : "Sign in"}
        </h1>
        <p className="mt-1.5 text-sm text-[#64748B]">
          {mode === "admin"
            ? "Sign in with your administrator credentials to manage the hall."
            : "Use your BINUSIAN NIM or Staff ID to book a court."}
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <div>
            <label
              htmlFor="binusId"
              className="mb-1.5 block text-xs font-semibold text-[#0F172A]"
            >
              {mode === "admin" ? "Administrator ID or Email" : "NIM / Staff ID"}
            </label>
            <input
              id="binusId"
              type="text"
              required
              autoComplete="username"
              placeholder={
                mode === "admin" ? "ADMIN001" : "e.g. 2702213456 or D1234"
              }
              value={binusId}
              onChange={(e) => setBinusId(e.target.value)}
              className="h-12 w-full rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm text-[#0F172A] shadow-2xs outline-none transition-colors placeholder:text-[#94A3B8] focus:border-[#0091D7]"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-xs font-semibold text-[#0F172A]"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-12 w-full rounded-xl border border-[#E2E8F0] bg-white pl-4 pr-11 text-sm text-[#0F172A] shadow-2xs outline-none transition-colors placeholder:text-[#94A3B8] focus:border-[#0091D7]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 cursor-pointer text-[#64748B] hover:text-[#0F172A]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0091D7] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#0077B3] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === "admin" ? "Sign In as Admin" : "Sign In"}
          </button>
        </form>

        {mode === "user" && (
          <p className="mt-6 text-center text-sm text-[#64748B]">
            New BINUSIAN?{" "}
            <Link
              href="/register"
              className="font-semibold text-[#0091D7] hover:underline"
            >
              Register Account
            </Link>
          </p>
        )}

        <div className="my-5 h-px w-full bg-[#E2E8F0]" />

        <div className="text-center">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setMode((prev) => (prev === "user" ? "admin" : "user"));
            }}
            className="cursor-pointer text-xs font-semibold text-[#64748B] transition-colors hover:text-[#0F172A]"
          >
            {mode === "user"
              ? "Facility Administrator? Admin Login →"
              : "← Back to Student / Staff Sign in"}
          </button>
        </div>
      </div>
    </div>
  );
}
