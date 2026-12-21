"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { getInitials, roleLabel } from "@/lib/hall";
import type { SessionUser } from "@/lib/auth";

interface ProfileClientProps {
  session: SessionUser;
  initialPhone: string;
  hostedCount: number;
  joinedCount: number;
}

export function ProfileClient({
  session,
  initialPhone,
  hostedCount,
  joinedCount,
}: ProfileClientProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState(session.fullName);
  const [phone, setPhone] = useState(initialPhone);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwErr, setPwErr] = useState<string | null>(null);

  const [signingOut, setSigningOut] = useState(false);

  async function handleSaveDetails(e: React.FormEvent) {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMsg(null);
    setProfileErr(null);

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileErr(data.error || "Unable to save changes.");
      } else {
        if (data.user?.fullName) {
          setFullName(data.user.fullName);
        }
        setProfileMsg("Account details updated.");
        router.refresh();
      }
    } catch {
      setProfileErr("Network error. Please try again.");
    } finally {
      setProfileSaving(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    setPwErr(null);

    if (newPassword !== confirmPassword) {
      setPwErr("New passwords do not match.");
      return;
    }

    setPwSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPwErr(data.error || "Unable to update password.");
      } else {
        setPwMsg("Password updated successfully.");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch {
      setPwErr("Network error. Please try again.");
    } finally {
      setPwSaving(false);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24 md:pb-16">
      <Navbar session={session} />

      <main className="mx-auto max-w-4xl space-y-6 px-4 pt-3 sm:px-8">
        {/* Identity & Activity Header Card */}
        <section className="rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-[0_6px_24px_rgba(15,23,42,0.05)] sm:p-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#0091D7] text-xl font-bold text-white shadow-sm">
                {getInitials(fullName)}
              </div>
              <div className="min-w-0">
                <h1 className="text-xl font-bold uppercase tracking-tight text-[#0F172A] sm:text-2xl">
                  {fullName}
                </h1>
                <p className="mt-1 text-sm font-semibold text-[#334155]">
                  {session.binusId}
                </p>
                <div className="mt-0.5 flex flex-col gap-0.5 text-xs font-medium text-[#64748B] sm:text-sm">
                  <span>
                    {session.role === "ADMIN"
                      ? "Facility Admin"
                      : roleLabel(session.role)}
                  </span>
                  <span className="truncate">{session.email}</span>
                </div>
              </div>
            </div>

            {session.role === "ADMIN" && (
              <Link
                href="/admin"
                className="inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-full bg-[#0F172A] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#1E293B] sm:w-fit sm:text-sm"
              >
                <ShieldCheck className="h-4 w-4 text-[#F8B133]" />
                Open Admin Portal
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[#F1F5F9] pt-5">
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-medium text-[#64748B]">
                Sessions Hosted
              </p>
              <p className="mt-1 text-2xl font-bold text-[#0F172A]">
                {hostedCount}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-medium text-[#64748B]">Games Joined</p>
              <p className="mt-1 text-2xl font-bold text-[#0091D7]">
                {joinedCount}
              </p>
            </div>
          </div>
        </section>

        {/* Account Details & Security Forms */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Editable Account Details */}
          <section className="rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-[#0F172A]">
              Account Details
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Keep your campus contact details up to date.
            </p>

            <form onSubmit={handleSaveDetails} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="profile-name"
                  className="mb-1.5 block text-xs font-semibold text-[#0F172A]"
                >
                  Full Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 text-sm text-[#0F172A] outline-none focus:border-[#0091D7] focus:bg-white"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-phone"
                  className="mb-1.5 block text-xs font-semibold text-[#0F172A]"
                >
                  Phone / WhatsApp
                </label>
                <input
                  id="profile-phone"
                  type="tel"
                  placeholder="e.g. 0812-3456-7890"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 text-sm text-[#0F172A] outline-none focus:border-[#0091D7] focus:bg-white"
                />
              </div>

              {profileErr && (
                <p className="text-xs font-medium text-red-600">{profileErr}</p>
              )}
              {profileMsg && (
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4F795B]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {profileMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={profileSaving}
                className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0091D7] text-xs font-semibold text-white transition-colors hover:bg-[#0077B3] disabled:opacity-60"
              >
                {profileSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save Account Details
              </button>
            </form>
          </section>

          {/* Change Password Card */}
          <section className="rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-[#0F172A]">
              Change Password
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Verify your current password before setting a new one.
            </p>

            <form onSubmit={handleChangePassword} className="mt-5 space-y-3.5">
              <div>
                <label
                  htmlFor="current-pw"
                  className="mb-1 block text-xs font-semibold text-[#0F172A]"
                >
                  Current Password
                </label>
                <input
                  id="current-pw"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-sm text-[#0F172A] outline-none focus:border-[#0091D7] focus:bg-white"
                />
              </div>

              <div>
                <label
                  htmlFor="new-pw"
                  className="mb-1 block text-xs font-semibold text-[#0F172A]"
                >
                  New Password
                </label>
                <input
                  id="new-pw"
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-sm text-[#0F172A] outline-none focus:border-[#0091D7] focus:bg-white"
                />
              </div>

              <div>
                <label
                  htmlFor="confirm-pw"
                  className="mb-1 block text-xs font-semibold text-[#0F172A]"
                >
                  Confirm New Password
                </label>
                <input
                  id="confirm-pw"
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-sm text-[#0F172A] outline-none focus:border-[#0091D7] focus:bg-white"
                />
              </div>

              {pwErr && (
                <p className="text-xs font-medium text-red-600">{pwErr}</p>
              )}
              {pwMsg && (
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4F795B]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {pwMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={pwSaving}
                className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#0091D7] hover:text-[#0091D7] disabled:opacity-60"
              >
                {pwSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Update Password
              </button>
            </form>
          </section>
        </div>

        {/* Sign Out Section (Hidden for ADMIN since Navbar already displays persistent Sign Out) */}
        {session.role !== "ADMIN" && (
          <section className="flex flex-col gap-4 rounded-2xl border border-[#E2E8F0] bg-white px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-bold text-[#0F172A]">Sign Out</p>
              <p className="text-xs text-[#64748B]">
                End your active BINUS SPORT session on this browser.
              </p>
            </div>
            <button
              type="button"
              disabled={signingOut}
              onClick={handleSignOut}
              className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-red-200 bg-red-50 px-5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-100 disabled:opacity-60 sm:w-auto"
            >
              {signingOut ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <LogOut className="h-3.5 w-3.5" />
              )}
              Sign Out
            </button>
          </section>
        )}
      </main>
    </div>
  );
}
