"use client";

import React, { useState } from "react";
import { Loader2, Lock, X } from "lucide-react";
import { formatDateReadable, formatTimeRange, roleLabel } from "@/lib/hall";

export interface LobbyGameItem {
  id: string;
  bookingCode: string;
  date: string;
  startHour: number;
  endHour: number;
  purpose: "ACADEMIC" | "STUDENT_ACTIVITY" | "EXTRACURRICULAR";
  visibility: "OPEN_ALL" | "LINK_CODE" | "INVITE_ONLY";
  notes: string | null;
  joinCode: string | null;
  isLiveNow: boolean;
  isHost: boolean;
  hasJoined: boolean;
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

interface JoinRestrictedGameModalProps {
  game: LobbyGameItem | null;
  onClose: () => void;
  onJoined: (gameId: string, joinCode: string) => void;
}

export function JoinRestrictedGameModal({
  game,
  onClose,
  onJoined,
}: JoinRestrictedGameModalProps) {
  const [codeInput, setCodeInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!game) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!game) return;
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch(`/api/games/${game.id}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ joinCode: codeInput }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(
          data.error ||
            "Invalid or expired join code. Please check with the host and try again."
        );
        setSubmitting(false);
        return;
      }

      onJoined(game.id, data.joinCode || codeInput.trim().toUpperCase());
      setCodeInput("");
      setSubmitting(false);
      onClose();
    } catch {
      setError("Network error. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="join-restricted-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/45 p-0 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="w-full max-w-[460px] rounded-t-3xl border border-[#E2E8F0] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.2)] sm:rounded-3xl sm:p-7">
        {/* Mobile drag handle */}
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[#CBD5E1] sm:hidden" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E0F2FE] text-[#0091D7]">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="join-restricted-title"
                className="text-lg font-bold tracking-tight text-[#0F172A]"
              >
                Join Restricted Game
              </h2>
              <p className="text-xs text-[#64748B]">
                Enter the host&apos;s Join Code or invite link to access this
                session.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] transition-colors hover:text-[#0F172A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Session Summary Box (Zero Status Pills) */}
        <div className="mt-5 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-bold text-[#0F172A]">
              {game.court.name}
            </span>
            <span className="text-xs font-medium text-[#64748B]">
              {game.visibility === "LINK_CODE"
                ? "Link / Code Only"
                : "Invite Only"}
            </span>
          </div>
          <p className="mt-1.5 text-sm font-semibold text-[#0F172A]">
            {formatDateReadable(game.date)} •{" "}
            {formatTimeRange(game.startHour, game.endHour)} WIB
          </p>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Hosted by {game.host.fullName} • {roleLabel(game.host.role)}
          </p>
        </div>

        {/* Direct Invite Link Note */}
        <div className="mt-3.5 rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] px-3.5 py-2.5 text-xs text-[#0369A1]">
          Have a direct invite link? Opening it admits you automatically without
          entering a code, or paste it below.
        </div>

        {/* Code Input Form */}
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="join-code-input"
              className="mb-1.5 block text-xs font-semibold text-[#0F172A]"
            >
              Enter System-Generated Join Code
            </label>
            <input
              id="join-code-input"
              type="text"
              required
              autoFocus
              placeholder="e.g. JOIN-8492 or paste invite link"
              value={codeInput}
              onChange={(e) => {
                setCodeInput(e.target.value);
                if (error) setError(null);
              }}
              className={`h-11 w-full rounded-xl border px-4 text-sm font-semibold tracking-wide outline-none transition-colors ${
                error
                  ? "border-red-400 bg-red-50 text-red-900 placeholder:text-red-300"
                  : "border-[#CBD5E1] bg-white text-[#0F172A] placeholder:font-normal placeholder:tracking-normal placeholder:text-[#94A3B8] focus:border-[#0091D7]"
              }`}
            />
            {error && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                {error}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2.5 pt-1">
            <button
              type="submit"
              disabled={submitting || !codeInput.trim()}
              className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0091D7] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#0077B3] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Verify & Join Game
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-9 w-full cursor-pointer rounded-full text-xs font-semibold text-[#64748B] transition-colors hover:text-[#0F172A]"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
