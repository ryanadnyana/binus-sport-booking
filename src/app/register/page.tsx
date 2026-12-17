"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Loader2 } from "lucide-react";
import { BinusSportLogo } from "@/components/BinusSportLogo";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [binusId, setBinusId] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"STUDENT" | "STAFF">("STUDENT");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, binusId, email, role, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Unable to register. Please verify your details.");
        setLoading(false);
        return;
      }

      router.push("/home");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-5 py-10">
      <div className="w-full max-w-[460px]">
        <Link
          href="/home"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] transition-colors hover:text-[#0F172A]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Sports Hub
        </Link>

        <div className="rounded-3xl border border-[#E2E8F0] bg-[#FFFFFF] p-7 shadow-[0_12px_36px_rgba(15,23,42,0.06)] sm:p-9">
          <div className="mb-6">
            <BinusSportLogo height={24} />
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Create your BINUS SPORT account
          </h1>
          <p className="mt-1.5 text-sm text-[#64748B]">
            Register with your BINUS @Malang student or staff credentials.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="fullName"
                className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
              >
                Full Name
              </label>
              <input
                id="fullName"
                type="text"
                required
                placeholder="e.g. Ryan Nararya"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 text-sm text-[#0F172A] outline-none transition-colors placeholder:text-[#94A3B8] focus:border-[#0091D7] focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="binusId"
                  className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
                >
                  NIM / Staff ID
                </label>
                <input
                  id="binusId"
                  type="text"
                  required
                  placeholder="e.g. 2702213456"
                  value={binusId}
                  onChange={(e) => setBinusId(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 text-sm text-[#0F172A] outline-none transition-colors placeholder:text-[#94A3B8] focus:border-[#0091D7] focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#0F172A]">
                  Campus Role
                </label>
                <div className="grid h-11 grid-cols-2 gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1">
                  <button
                    type="button"
                    onClick={() => setRole("STUDENT")}
                    className={`cursor-pointer rounded-lg text-xs font-semibold transition-colors ${
                      role === "STUDENT"
                        ? "bg-[#0091D7] text-white shadow-xs"
                        : "text-[#64748B] hover:text-[#0F172A]"
                    }`}
                  >
                    Student
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("STAFF")}
                    className={`cursor-pointer rounded-lg text-xs font-semibold transition-colors ${
                      role === "STAFF"
                        ? "bg-[#0091D7] text-white shadow-xs"
                        : "text-[#64748B] hover:text-[#0F172A]"
                    }`}
                  >
                    Staff
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
              >
                BINUS Email
              </label>
              <input
                id="email"
                type="email"
                required
                placeholder="name@binus.ac.id"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 text-sm text-[#0F172A] outline-none transition-colors placeholder:text-[#94A3B8] focus:border-[#0091D7] focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  placeholder="Minimum 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] pl-4 pr-11 text-sm text-[#0F172A] outline-none transition-colors placeholder:text-[#94A3B8] focus:border-[#0091D7] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[#64748B] hover:text-[#0F172A]"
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
              className="mt-2 inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0091D7] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#0077B3] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Create Account & Enter Lobby
            </button>
          </form>

          <p className="mt-6 border-t border-[#F1F5F9] pt-5 text-center text-sm text-[#64748B]">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#0091D7] hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
