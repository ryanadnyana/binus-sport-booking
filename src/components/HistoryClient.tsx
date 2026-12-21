"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CalendarPlus,
  Check,
  Copy,
  Link2,
  Loader2,
  LogOut,
  Plus,
  Users,
  X,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import {
  formatDateReadable,
  formatTimeRange,
  purposeLabel,
} from "@/lib/hall";
import type { SessionUser } from "@/lib/auth";

export interface MyBookingItem {
  id: string;
  bookingCode: string;
  joinCode: string;
  date: string;
  startHour: number;
  endHour: number;
  purpose: string;
  visibility: "OPEN_ALL" | "LINK_CODE" | "INVITE_ONLY";
  notes: string | null;
  status: "CONFIRMED" | "CANCELLED" | "COMPLETED";
  isHost: boolean;
  isUpcoming: boolean;
  court: {
    id: string;
    slug: string;
    name: string;
    sportType: string;
  };
  host: {
    id: string;
    fullName: string;
    binusId: string;
    role: string;
  };
  participants: {
    id: string;
    fullName: string;
    binusId: string;
  }[];
}

interface HistoryClientProps {
  session: SessionUser;
  initialUpcoming: MyBookingItem[];
  initialPast: MyBookingItem[];
}

export function HistoryClient({
  session,
  initialUpcoming,
  initialPast,
}: HistoryClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const [upcoming, setUpcoming] = useState<MyBookingItem[]>(initialUpcoming);
  const [past, setPast] = useState<MyBookingItem[]>(initialPast);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<MyBookingItem | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  async function handleCopy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      // ignore clipboard errors
    }
  }

  async function handleConfirmCancelOrLeave() {
    if (!confirmTarget) return;
    setActionLoading(true);
    setActionError(null);

    try {
      const endpoint = confirmTarget.isHost
        ? `/api/bookings/${confirmTarget.id}/cancel`
        : `/api/bookings/${confirmTarget.id}/leave`;
      const res = await fetch(endpoint, {
        method: "POST",
      });
      const data = await res.json();

      if (!res.ok) {
        setActionError(data.error || "Unable to update this session.");
        setActionLoading(false);
        return;
      }

      setUpcoming((prev) => prev.filter((item) => item.id !== confirmTarget.id));
      if (confirmTarget.isHost && data.action === "CANCELLED") {
        setPast((prev) => [
          { ...confirmTarget, status: "CANCELLED", isUpcoming: false },
          ...prev,
        ]);
      }

      setActionLoading(false);
      setConfirmTarget(null);
      router.refresh();
    } catch {
      setActionError("Network error. Please try again.");
      setActionLoading(false);
    }
  }

  const activeList = tab === "upcoming" ? upcoming : past;

  const isUpcomingEmpty = tab === "upcoming" && upcoming.length === 0;

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24 md:pb-16">
      <Navbar session={session} hideMobileBookCta={isUpcomingEmpty} />

      <main className="mx-auto max-w-7xl px-4 pt-3 sm:px-8">
        {/* Header Row */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
              My Bookings
            </h1>
            <p className="mt-1 text-sm text-[#64748B]">
              Manage your Multipurpose Hall reservations and joined campus games.
            </p>
          </div>

          {!isUpcomingEmpty && (
            <Link
              href="/booking"
              className="hidden h-11 w-fit shrink-0 items-center gap-2 rounded-full bg-[#0091D7] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#0077B3] md:inline-flex"
            >
              <Plus className="h-4 w-4" />
              Book a Court
            </Link>
          )}
        </div>

        {/* Segmented Tabs */}
        <div className="mt-6 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab("upcoming")}
            className={`h-10 cursor-pointer rounded-full px-5 text-xs font-semibold transition-colors sm:text-sm ${
              tab === "upcoming"
                ? "bg-[#0091D7] text-white shadow-xs"
                : "border border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1]"
            }`}
          >
            Upcoming Sessions ({upcoming.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("past")}
            className={`h-10 cursor-pointer rounded-full px-5 text-xs font-semibold transition-colors sm:text-sm ${
              tab === "past"
                ? "bg-[#0091D7] text-white shadow-xs"
                : "border border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1]"
            }`}
          >
            Past & Cancelled ({past.length})
          </button>
        </div>

        {/* Session Cards List */}
        {activeList.length === 0 ? (
          <section className="mt-6 flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#CBD5E1] bg-white px-6 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#E0F2FE] text-[#0091D7]">
              <CalendarPlus className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-[#0F172A]">
              {tab === "upcoming"
                ? "No upcoming bookings yet"
                : "No past or cancelled sessions"}
            </h2>
            <p className="mt-1 max-w-md text-sm text-[#64748B]">
              {tab === "upcoming"
                ? "Reserve a court in the BINUS @Malang Multipurpose Hall or join an active session from the Home lobby."
                : "Your completed and cancelled reservations will appear here for reference."}
            </p>
            {tab === "upcoming" && (
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/booking"
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-[#0091D7] px-6 text-sm font-semibold text-white hover:bg-[#0077B3]"
                >
                  <Plus className="h-4 w-4" />
                  Book a Court
                </Link>
                <Link
                  href="/home"
                  className="inline-flex h-11 items-center rounded-full border border-[#CBD5E1] bg-white px-5 text-sm font-semibold text-[#0F172A] hover:border-[#0091D7] hover:text-[#0091D7]"
                >
                  Browse Open Games
                </Link>
              </div>
            )}
          </section>
        ) : (
          <section className="mt-6 space-y-4">
            {activeList.map((item) => {
              const origin =
                typeof window !== "undefined"
                  ? window.location.origin
                  : "https://binussport.ac.id";
              const inviteUrl = `${origin}/join/${item.joinCode}`;

              return (
                <article
                  key={item.id}
                  className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_4px_16px_rgba(15,23,42,0.04)] sm:p-6"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    {/* Left: Identity & Schedule (Clean Unboxed Typography, Zero Status Pills) */}
                    <div className="space-y-1.5">
                      <p className="flex flex-wrap items-center gap-1.5 text-xs text-[#64748B]">
                        <span className="font-mono font-bold text-[#0091D7]">
                          {item.bookingCode}
                        </span>
                        <span>•</span>
                        <span className="font-semibold text-[#0F172A]">
                          {item.isHost ? "Hosted by You" : "Joined Game"}
                        </span>
                        <span>•</span>
                        <span
                          className={`font-semibold ${
                            item.status === "CONFIRMED"
                              ? "text-[#4F795B]"
                              : item.status === "COMPLETED"
                                ? "text-[#0F172A]"
                                : "text-[#64748B]"
                          }`}
                        >
                          {item.status === "CONFIRMED"
                            ? "Confirmed"
                            : item.status === "COMPLETED"
                              ? "Completed"
                              : "Cancelled"}
                        </span>
                      </p>

                      <div>
                        <h2 className="text-lg font-bold text-[#0F172A]">
                          {item.court.name}
                        </h2>
                        <p className="text-sm font-semibold text-[#334155]">
                          {formatDateReadable(item.date)} •{" "}
                          {formatTimeRange(item.startHour, item.endHour)} WIB
                        </p>
                        <p className="mt-0.5 text-xs text-[#64748B]">
                          {purposeLabel(item.purpose)} •{" "}
                          {item.visibility === "OPEN_ALL"
                            ? "Open to all BINUSIANs"
                            : item.visibility === "LINK_CODE"
                              ? "Requires invite link or Join Code"
                              : "Invite only"}
                        </p>
                        {item.notes && (
                          <p className="mt-1 text-xs text-[#64748B]">
                            {item.notes}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#64748B]">
                        <Users className="h-3.5 w-3.5 text-[#0091D7]" />
                        <span className="font-semibold text-[#0F172A]">
                          {item.participants.length} joined:
                        </span>
                        <span>
                          {item.participants
                            .slice(0, 4)
                            .map((p) => p.fullName)
                            .join(", ")}
                          {item.participants.length > 4
                            ? ` +${item.participants.length - 4} more`
                            : ""}
                        </span>
                      </div>
                    </div>

                    {/* Right: Quick Invite & Cancel/Leave Actions (Upcoming Only) */}
                    {item.isUpcoming && (
                      <div className="flex flex-wrap items-center gap-2 lg:flex-col lg:items-end">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              handleCopy(item.joinCode, `${item.id}-code`)
                            }
                            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#0091D7]/30 bg-[#E0F2FE] px-3.5 text-xs font-semibold text-[#0091D7] transition-colors hover:bg-[#0091D7] hover:text-white"
                          >
                            {copiedKey === `${item.id}-code` ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                Copied {item.joinCode}
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                {item.joinCode}
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleCopy(inviteUrl, `${item.id}-link`)
                            }
                            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#CBD5E1] bg-white px-3.5 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#0091D7] hover:text-[#0091D7]"
                          >
                            {copiedKey === `${item.id}-link` ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-[#0091D7]" />
                                Link Copied
                              </>
                            ) : (
                              <>
                                <Link2 className="h-3.5 w-3.5" />
                                Copy Invite Link
                              </>
                            )}
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setActionError(null);
                            setConfirmTarget(item);
                          }}
                          className={
                            item.isHost
                              ? "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-red-200 bg-white px-4 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
                              : "border border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200 rounded-full px-4 py-1.5 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer bg-white h-9"
                          }
                        >
                          {item.isHost ? (
                            <>
                              <X className="h-3.5 w-3.5" />
                              Cancel Booking
                            </>
                          ) : (
                            <>
                              <LogOut className="h-3.5 w-3.5" />
                              Leave Game
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>

      {/* Cancel / Leave Confirmation Dialog */}
      {confirmTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-[440px] rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#0F172A]">
                  {confirmTarget.isHost
                    ? "Cancel Reservation?"
                    : "Leave Campus Session?"}
                </h2>
                <p className="mt-1 text-xs text-[#64748B]">
                  {confirmTarget.isHost
                    ? "Cancelling this reservation immediately releases the Multipurpose Hall time slot so other BINUSIANs can book it."
                    : "You will be removed from this session's participant list. You can rejoin later if the session is still open."}
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs">
              <p className="font-bold text-[#0F172A]">
                {confirmTarget.court.name} ({confirmTarget.bookingCode})
              </p>
              <p className="mt-0.5 text-[#64748B]">
                {formatDateReadable(confirmTarget.date)} •{" "}
                {formatTimeRange(confirmTarget.startHour, confirmTarget.endHour)}{" "}
                WIB
              </p>
            </div>

            {actionError && (
              <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {actionError}
              </p>
            )}

            <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className="h-10 w-full cursor-pointer rounded-full border border-[#CBD5E1] bg-white px-5 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] sm:w-auto"
              >
                Keep Session
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleConfirmCancelOrLeave}
                className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-red-600 px-5 text-xs font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-60 sm:w-auto"
              >
                {actionLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {confirmTarget.isHost ? "Yes, Cancel Booking" : "Yes, Leave Game"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
