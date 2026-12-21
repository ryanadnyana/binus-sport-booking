"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, CheckCircle2, Copy, Link2 } from "lucide-react";
import { formatDateReadable, formatTimeRange } from "@/lib/hall";

export interface ConfirmedBookingData {
  bookingCode: string;
  courtName: string;
  date: string;
  startHour: number;
  endHour: number;
  visibility: "OPEN_ALL" | "LINK_CODE" | "INVITE_ONLY";
  joinCode: string;
}

interface BookingConfirmedModalProps {
  booking: ConfirmedBookingData | null;
  onClose: () => void;
}

export function BookingConfirmedModal({
  booking,
  onClose,
}: BookingConfirmedModalProps) {
  const [copiedType, setCopiedType] = useState<"code" | "link" | null>(null);

  if (!booking) return null;

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://binussport.ac.id";
  const inviteLink = `${origin}/join/${booking.joinCode}`;
  const displayLink = `binussport.ac.id/join/${booking.joinCode}`;

  async function handleCopy(value: string, type: "code" | "link") {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2200);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-confirmed-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-[460px] rounded-3xl border border-[#E2E8F0] bg-white p-7 shadow-[0_24px_60px_rgba(15,23,42,0.2)]">
        {/* Checkmark Header */}
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E0F2FE] text-[#0091D7]">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h2
            id="booking-confirmed-title"
            className="mt-3.5 text-2xl font-bold tracking-tight text-[#0F172A]"
          >
            Booking Confirmed
          </h2>
          <p className="mt-1 text-xs text-[#64748B]">
            Slot reserved and Multipurpose Hall availability updated.
          </p>
        </div>

        {/* Receipt Summary Box */}
        <div className="mt-5 space-y-2.5 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[#64748B]">Booking ID</span>
            <span className="font-bold text-[#0091D7]">
              {booking.bookingCode}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#64748B]">Facility</span>
            <span className="font-bold text-[#0F172A]">{booking.courtName}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#64748B]">Date & Time</span>
            <span className="font-semibold text-[#0F172A]">
              {formatDateReadable(booking.date)} •{" "}
              {formatTimeRange(booking.startHour, booking.endHour)} WIB
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#64748B]">Hall Lock Check</span>
            <span className="font-semibold text-[#4F795B]">
              Verified Available
            </span>
          </div>
        </div>

        {/* Invite & Access Box */}
        <div className="mt-4 space-y-2.5 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#0F172A]">
              Invite & Access
            </span>
            <span className="text-xs font-medium text-[#64748B]">
              {booking.visibility === "OPEN_ALL"
                ? "Open to all BINUSIANs"
                : booking.visibility === "LINK_CODE"
                  ? "Requires link or Join Code"
                  : "Invite only"}
            </span>
          </div>

          {/* Auto-Generated Join Code Row */}
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2.5">
            <div>
              <p className="text-[11px] text-[#64748B]">
                Auto-Generated Join Code
              </p>
              <p className="text-sm font-bold tracking-wider text-[#0F172A]">
                {booking.joinCode}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(booking.joinCode, "code")}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[#0091D7]/30 bg-[#E0F2FE] px-3 text-xs font-semibold text-[#0091D7] transition-colors hover:bg-[#0091D7] hover:text-white"
            >
              {copiedType === "code" ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Code
                </>
              )}
            </button>
          </div>

          {/* Shareable Invite Link Row */}
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2.5">
            <div className="min-w-0">
              <p className="text-[11px] text-[#64748B]">Shareable Invite Link</p>
              <p className="truncate text-xs font-semibold text-[#0091D7]">
                {displayLink}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(inviteLink, "link")}
              className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#0091D7] hover:text-[#0091D7]"
            >
              {copiedType === "link" ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#0091D7]" />
                  Copied
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" />
                  Copy Link
                </>
              )}
            </button>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="mt-6 flex flex-col items-center gap-3">
          <Link
            href="/history"
            onClick={onClose}
            className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[#0091D7] text-sm font-semibold text-white transition-colors hover:bg-[#0077B3]"
          >
            View My Bookings
          </Link>
          <Link
            href="/home"
            onClick={onClose}
            className="text-xs font-semibold text-[#64748B] transition-colors hover:text-[#0F172A]"
          >
            Back to Home Lobby
          </Link>
        </div>
      </div>
    </div>
  );
}
