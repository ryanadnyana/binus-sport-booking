"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CalendarPlus,
  Check,
  Copy,
  Loader2,
  Lock,
  LogOut,
  Plus,
  Search,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import {
  JoinRestrictedGameModal,
  type LobbyGameItem,
} from "@/components/JoinRestrictedGameModal";
import {
  formatDateReadable,
  formatTimeRange,
  getGreetingJakarta,
  getInitials,
  purposeLabel,
  roleLabel,
} from "@/lib/hall";
import type { SessionUser } from "@/lib/auth";

const SPORT_FILTERS = [
  { key: "all", label: "All" },
  { key: "basketball", label: "Basketball" },
  { key: "futsal", label: "Futsal" },
  { key: "volleyball", label: "Volleyball" },
  { key: "badminton-a", label: "Badminton A" },
  { key: "badminton-b", label: "Badminton B" },
];

interface HomeLobbyClientProps {
  session: SessionUser | null;
  initialGames: LobbyGameItem[];
}

export function HomeLobbyClient({
  session,
  initialGames,
}: HomeLobbyClientProps) {
  const router = useRouter();
  const [games, setGames] = useState<LobbyGameItem[]>(initialGames);
  const [selectedFilter, setSelectedFilter] = useState("all");
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [confirmActionGame, setConfirmActionGame] =
    useState<LobbyGameItem | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [modalGame, setModalGame] = useState<LobbyGameItem | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [joinCodeQuery, setJoinCodeQuery] = useState("");
  const [codeLookupGame, setCodeLookupGame] = useState<LobbyGameItem | null>(
    null
  );
  const [codeLookupLoading, setCodeLookupLoading] = useState(false);
  const [codeLookupNotFound, setCodeLookupNotFound] = useState(false);
  const [codeJoinError, setCodeJoinError] = useState<string | null>(null);

  const greeting = getGreetingJakarta();
  const firstName = session?.fullName.split(" ")[0] || "";

  const normalizedJoinCode = useMemo(() => {
    const trimmed = joinCodeQuery.trim();
    if (!trimmed) return "";
    const linkMatch = trimmed.match(/\/join\/([A-Za-z0-9-]+)/i);
    return (linkMatch?.[1] ?? trimmed).toUpperCase().replace(/\s+/g, "");
  }, [joinCodeQuery]);

  const localCodeMatch = useMemo(() => {
    if (normalizedJoinCode.length < 4) return null;
    const candidates = normalizedJoinCode.startsWith("JOIN-")
      ? [normalizedJoinCode]
      : [normalizedJoinCode, `JOIN-${normalizedJoinCode}`];
    return (
      games.find(
        (g) =>
          g.joinCode && candidates.includes(g.joinCode.trim().toUpperCase())
      ) || null
    );
  }, [games, normalizedJoinCode]);

  useEffect(() => {
    setCodeJoinError(null);

    if (normalizedJoinCode.length < 4) {
      setCodeLookupGame(null);
      setCodeLookupLoading(false);
      setCodeLookupNotFound(false);
      return;
    }

    if (localCodeMatch) {
      setCodeLookupGame(localCodeMatch);
      setCodeLookupLoading(false);
      setCodeLookupNotFound(false);
      return;
    }

    const controller = new AbortController();
    setCodeLookupLoading(true);
    setCodeLookupNotFound(false);

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/games/by-code/${encodeURIComponent(normalizedJoinCode)}`,
          { signal: controller.signal }
        );
        if (!res.ok) {
          setCodeLookupGame(null);
          setCodeLookupNotFound(true);
          setCodeLookupLoading(false);
          return;
        }
        const data = await res.json();
        if (data?.game) {
          setCodeLookupGame(data.game as LobbyGameItem);
          setCodeLookupNotFound(false);
        } else {
          setCodeLookupGame(null);
          setCodeLookupNotFound(true);
        }
        setCodeLookupLoading(false);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setCodeLookupGame(null);
          setCodeLookupNotFound(true);
          setCodeLookupLoading(false);
        }
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [normalizedJoinCode, localCodeMatch]);

  const matchedCodeGame = localCodeMatch || codeLookupGame;

  const nextUserSession = useMemo(() => {
    if (!session) return null;
    return games.find((g) => g.hasJoined || g.isHost) || null;
  }, [games, session]);

  const filteredGames = useMemo(() => {
    if (selectedFilter === "all") return games;
    return games.filter((g) => g.court.slug === selectedFilter);
  }, [games, selectedFilter]);

  async function handleCopyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2200);
    } catch {
      // ignore clipboard errors
    }
  }

  async function handleOpenJoin(game: LobbyGameItem) {
    if (!session) {
      router.push("/login?redirect=/home");
      return;
    }

    if (game.visibility !== "OPEN_ALL") {
      setModalGame(game);
      return;
    }

    setJoiningId(game.id);
    try {
      const res = await fetch(`/api/games/${game.id}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (res.ok) {
        markJoinedLocally(game.id, data.joinCode || game.joinCode);
      }
    } finally {
      setJoiningId(null);
    }
  }

  async function handleDirectCodeJoin(game: LobbyGameItem) {
    if (!session) {
      router.push("/login?redirect=/home");
      return;
    }

    setJoiningId(game.id);
    setCodeJoinError(null);
    try {
      const codeToSubmit = game.joinCode || normalizedJoinCode;
      const res = await fetch(`/api/games/${game.id}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ joinCode: codeToSubmit }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCodeJoinError(
          data.error || "Unable to join this session. Please check the code."
        );
        return;
      }

      const resolvedCode = data.joinCode || game.joinCode;
      const updatedGame: LobbyGameItem = {
        ...game,
        hasJoined: true,
        joinCode: resolvedCode,
        participants: game.participants.some((p) => p.id === session.userId)
          ? game.participants
          : [
              ...game.participants,
              {
                id: session.userId,
                fullName: session.fullName,
                binusId: session.binusId,
              },
            ],
      };

      setCodeLookupGame(updatedGame);
      setGames((prev) => {
        const exists = prev.some((g) => g.id === game.id);
        if (exists) {
          return prev.map((g) => (g.id === game.id ? updatedGame : g));
        }
        return [updatedGame, ...prev];
      });
    } catch {
      setCodeJoinError("Network error. Please try again.");
    } finally {
      setJoiningId(null);
    }
  }

  function markJoinedLocally(gameId: string, joinCode: string | null) {
    if (!session) return;
    setGames((prev) =>
      prev.map((g) => {
        if (g.id !== gameId) return g;
        const alreadyInList = g.participants.some(
          (p) => p.id === session.userId
        );
        return {
          ...g,
          hasJoined: true,
          joinCode: joinCode || g.joinCode,
          participants: alreadyInList
            ? g.participants
            : [
                ...g.participants,
                {
                  id: session.userId,
                  fullName: session.fullName,
                  binusId: session.binusId,
                },
              ],
        };
      })
    );
  }

  async function handleConfirmLeaveOrCancel() {
    if (!confirmActionGame || !session) return;
    const target = confirmActionGame;
    setActionLoadingId(target.id);
    setActionError(null);

    try {
      const endpoint = target.isHost
        ? `/api/bookings/${target.id}/cancel`
        : `/api/bookings/${target.id}/leave`;
      const res = await fetch(endpoint, { method: "POST" });
      const data = await res.json();

      if (!res.ok) {
        setActionError(
          data.error || "Unable to update this session. Please try again."
        );
        setActionLoadingId(null);
        return;
      }

      if (target.isHost) {
        setGames((prev) => prev.filter((g) => g.id !== target.id));
        setCodeLookupGame((prev) => (prev?.id === target.id ? null : prev));
      } else {
        const applyLeft = (g: LobbyGameItem): LobbyGameItem => ({
          ...g,
          hasJoined: false,
          joinCode: g.visibility === "OPEN_ALL" ? g.joinCode : null,
          participants: g.participants.filter((p) => p.id !== session.userId),
        });
        setGames((prev) =>
          prev.map((g) => (g.id === target.id ? applyLeft(g) : g))
        );
        setCodeLookupGame((prev) =>
          prev?.id === target.id ? applyLeft(prev) : prev
        );
      }

      setActionLoadingId(null);
      setConfirmActionGame(null);
      router.refresh();
    } catch {
      setActionError("Network error. Please try again.");
      setActionLoadingId(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24 md:pb-16">
      <Navbar session={session} hideMobileBookCta={filteredGames.length === 0} />

      <main className="mx-auto max-w-7xl px-4 pt-3 sm:px-8">
        {/* Top Action Header (Zero Status Pills) */}
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
              {session
                ? `${greeting}, ${firstName}!`
                : "Welcome to BINUS @Malang Sports Hub!"}
            </h1>
            <p className="mt-1 text-sm text-[#64748B]">
              Join an active campus session or reserve a court at BINUS @Malang
              Multipurpose Hall.
            </p>
          </div>

          {filteredGames.length > 0 && (
            <Link
              href={session ? "/booking" : "/login?redirect=/booking"}
              className="hidden h-11 w-fit shrink-0 items-center gap-2 rounded-full bg-[#0091D7] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#0077B3] md:inline-flex"
            >
              <Plus className="h-4 w-4" />
              Book a Court
            </Link>
          )}
        </section>

        {/* Your Next Session Banner (Authenticated Users) */}
        {nextUserSession && (
          <section className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-[#BAE6FD] bg-[#E0F2FE] px-5 py-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0091D7] text-white">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#0369A1]">
                  Your Next Session
                </p>
                <p className="mt-0.5 text-sm font-bold text-[#0F172A]">
                  {nextUserSession.court.name} •{" "}
                  {formatDateReadable(nextUserSession.date)} •{" "}
                  {formatTimeRange(
                    nextUserSession.startHour,
                    nextUserSession.endHour
                  )}{" "}
                  WIB
                </p>
                <p className="text-xs text-[#475569]">
                  {nextUserSession.isHost ? "Hosted by you" : `Hosted by ${nextUserSession.host.fullName}`} •{" "}
                  {nextUserSession.participants.length} joined
                </p>
              </div>
            </div>

            {nextUserSession.joinCode && (
              <button
                type="button"
                onClick={() => handleCopyCode(nextUserSession.joinCode!)}
                className="inline-flex h-9 w-fit shrink-0 cursor-pointer items-center gap-2 rounded-full border border-[#0091D7]/30 bg-white px-4 text-xs font-semibold text-[#0F172A] shadow-xs transition-colors hover:bg-[#F0F9FF]"
              >
                {copiedCode === nextUserSession.joinCode ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#0091D7]" />
                    Copied {nextUserSession.joinCode}
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[#0091D7]" />
                    Copy Join Code ({nextUserSession.joinCode})
                  </>
                )}
              </button>
            )}
          </section>
        )}

        {/* Mobile Join Code Search Bar (Fallback when invite link fails) */}
        <section className="mt-5 md:hidden">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!session) {
                router.push("/login");
                return;
              }
              if (matchedCodeGame && !matchedCodeGame.hasJoined) {
                handleDirectCodeJoin(matchedCodeGame);
              }
            }}
          >
            <label htmlFor="mobile-join-code-search" className="sr-only">
              Enter friend&apos;s Join Code
            </label>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
              />
              <input
                id="mobile-join-code-search"
                type="text"
                value={joinCodeQuery}
                onChange={(e) => setJoinCodeQuery(e.target.value)}
                placeholder="Enter friend's Join Code (e.g. JOIN-S2FH)..."
                autoComplete="off"
                spellCheck={false}
                className="h-11 w-full rounded-full border border-[#E2E8F0] bg-white pl-10 pr-10 text-sm text-[#0F172A] shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition-colors placeholder:text-[#94A3B8] focus:border-[#0091D7] focus:outline-none focus:ring-2 focus:ring-[#0091D7]/15"
              />
              {codeLookupLoading ? (
                <Loader2 className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[#0091D7]" />
              ) : joinCodeQuery ? (
                <button
                  type="button"
                  aria-label="Clear Join Code"
                  onClick={() => {
                    setJoinCodeQuery("");
                    setCodeLookupGame(null);
                    setCodeLookupNotFound(false);
                    setCodeJoinError(null);
                  }}
                  className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          </form>

          {codeLookupNotFound && normalizedJoinCode.length >= 4 && (
            <p className="mt-2 px-2 text-xs text-[#64748B]">
              No active session found for{" "}
              <span className="font-semibold text-[#0F172A]">
                {normalizedJoinCode}
              </span>
              . Double-check the code with your friend.
            </p>
          )}

          {matchedCodeGame && (
            <div className="mt-3">
              <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-[#0091D7]">
                Session Found for {matchedCodeGame.joinCode || normalizedJoinCode}
              </p>
              <article className="flex flex-col justify-between rounded-2xl border border-[#BAE6FD] bg-white p-5 shadow-[0_6px_20px_rgba(0,145,215,0.08)]">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-base font-bold tracking-tight text-[#0F172A]">
                      {matchedCodeGame.court.name}
                    </h3>
                    <span className="text-xs font-medium text-[#64748B]">
                      {purposeLabel(matchedCodeGame.purpose)}
                    </span>
                  </div>

                  <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-[#64748B]">
                    {matchedCodeGame.visibility === "OPEN_ALL" ? (
                      <span>Open to all BINUSIANs</span>
                    ) : matchedCodeGame.visibility === "LINK_CODE" ? (
                      <>
                        <Lock className="h-3 w-3 text-[#64748B]" />
                        <span>Link / Code Only</span>
                      </>
                    ) : (
                      <>
                        <Lock className="h-3 w-3 text-[#64748B]" />
                        <span>Invite Only</span>
                      </>
                    )}
                  </p>

                  <div className="mt-3">
                    <p className="text-[15px] font-bold text-[#0F172A]">
                      {formatDateReadable(matchedCodeGame.date)} •{" "}
                      {formatTimeRange(
                        matchedCodeGame.startHour,
                        matchedCodeGame.endHour
                      )}{" "}
                      WIB
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      Booked by {matchedCodeGame.host.fullName} •{" "}
                      {roleLabel(matchedCodeGame.host.role)}
                    </p>
                    {matchedCodeGame.notes && (
                      <p className="mt-2 line-clamp-2 text-xs text-[#475569]">
                        {matchedCodeGame.notes}
                      </p>
                    )}
                  </div>

                  <div className="my-3.5 h-px w-full bg-[#F1F5F9]" />

                  <div className="flex items-center gap-2.5">
                    <div className="flex -space-x-1.5">
                      {matchedCodeGame.participants.slice(0, 2).map((p, idx) => (
                        <span
                          key={p.id}
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-white text-[10px] font-bold ${
                            idx === 0
                              ? "bg-[#0091D7] text-white"
                              : "bg-[#F8B133] text-[#0F172A]"
                          }`}
                        >
                          {getInitials(p.fullName)}
                        </span>
                      ))}
                      {matchedCodeGame.participants.length > 2 && (
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#0F172A] text-[10px] font-bold text-white">
                          +{matchedCodeGame.participants.length - 2}
                        </span>
                      )}
                      {matchedCodeGame.participants.length === 0 && (
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#F1F5F9] text-[#64748B]">
                          <Users className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-[#475569]">
                      {matchedCodeGame.participants
                        .slice(0, 2)
                        .map((p) => p.fullName)
                        .join(", ")}
                      {matchedCodeGame.participants.length > 2
                        ? ` +${matchedCodeGame.participants.length - 2} joined`
                        : " joined"}
                    </p>
                  </div>
                </div>

                {codeJoinError && (
                  <p
                    role="alert"
                    className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                  >
                    {codeJoinError}
                  </p>
                )}

                <div className="mt-4">
                  {matchedCodeGame.isHost ? (
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0091D7]">
                        <Check className="h-3.5 w-3.5" />
                        Hosted by You
                      </span>
                      <button
                        type="button"
                        disabled={actionLoadingId === matchedCodeGame.id}
                        onClick={() => {
                          setActionError(null);
                          setConfirmActionGame(matchedCodeGame);
                        }}
                        className="border border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200 rounded-full px-4 py-1.5 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {actionLoadingId === matchedCodeGame.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <X className="h-3.5 w-3.5" />
                        )}
                        Cancel Booking
                      </button>
                    </div>
                  ) : matchedCodeGame.hasJoined ? (
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0091D7]">
                        <Check className="h-3.5 w-3.5" />
                        Joined
                      </span>
                      <button
                        type="button"
                        disabled={actionLoadingId === matchedCodeGame.id}
                        onClick={() => {
                          setActionError(null);
                          setConfirmActionGame(matchedCodeGame);
                        }}
                        className="border border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200 rounded-full px-4 py-1.5 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {actionLoadingId === matchedCodeGame.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <LogOut className="h-3.5 w-3.5" />
                        )}
                        Leave Game
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={joiningId === matchedCodeGame.id}
                      onClick={() => handleDirectCodeJoin(matchedCodeGame)}
                      className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0091D7] text-xs font-semibold text-white transition-colors hover:bg-[#0077B3] disabled:opacity-60"
                    >
                      {joiningId === matchedCodeGame.id && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      )}
                      Join Game
                    </button>
                  )}
                </div>
              </article>
            </div>
          )}
        </section>

        {/* Sport Filter Bar */}
        <section className="mt-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 overflow-x-auto py-1.5 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            {SPORT_FILTERS.map((filter) => {
              const active = selectedFilter === filter.key;
              return (
                <button
                  key={filter.key}
                  type="button"
                  onClick={() => setSelectedFilter(filter.key)}
                  className={`h-9 shrink-0 cursor-pointer rounded-full px-4 text-xs font-semibold transition-colors sm:text-sm ${
                    active
                      ? "bg-[#0091D7] text-white shadow-xs"
                      : "border border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1] hover:text-[#0F172A]"
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>

          <p className="shrink-0 text-xs font-semibold text-[#64748B]">
            {filteredGames.length}{" "}
            {filteredGames.length === 1 ? "Active & Upcoming Session" : "Active & Upcoming Sessions"}
          </p>
        </section>

        {/* Active & Upcoming Game Cards Grid (Desktop 3-col / Mobile 1-col) */}
        {filteredGames.length === 0 ? (
          <section className="mt-6 flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#CBD5E1] bg-white px-6 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#E0F2FE] text-[#0091D7]">
              <CalendarPlus className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-[#0F172A]">
              No upcoming sessions{" "}
              {selectedFilter !== "all" ? "for this court yet" : "scheduled yet"}
            </h2>
            <p className="mt-1 max-w-md text-sm text-[#64748B]">
              Be the first to reserve BINUS @Malang Multipurpose Hall and open a
              game lobby for fellow students and staff.
            </p>
            <Link
              href={session ? "/booking" : "/login?redirect=/booking"}
              className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#0091D7] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#0077B3]"
            >
              <Plus className="h-4 w-4" />
              Book a Court
            </Link>
          </section>
        ) : (
          <section className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredGames.map((game) => {
              const firstTwo = game.participants.slice(0, 2);
              const extraCount = Math.max(0, game.participants.length - 2);
              const namesSummary =
                firstTwo.map((p) => p.fullName).join(", ") +
                (extraCount > 0 ? ` +${extraCount} joined` : " joined");

              return (
                <article
                  key={game.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_4px_16px_rgba(15,23,42,0.04)] transition-shadow hover:shadow-[0_10px_28px_rgba(15,23,42,0.08)]"
                >
                  <div>
                    {/* Clean Unboxed Card Header (Zero Status Pills) */}
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-base font-bold tracking-tight text-[#0F172A]">
                          {game.court.name}
                        </h3>
                        <span className="text-xs font-medium text-[#64748B]">
                          {purposeLabel(game.purpose)}
                        </span>
                      </div>

                      <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-[#64748B]">
                        {game.visibility === "OPEN_ALL" ? (
                          <span>Open to all BINUSIANs</span>
                        ) : game.visibility === "LINK_CODE" ? (
                          <>
                            <Lock className="h-3 w-3 text-[#64748B]" />
                            <span>Requires invite link or Join Code</span>
                          </>
                        ) : (
                          <>
                            <Lock className="h-3 w-3 text-[#64748B]" />
                            <span>Invite only</span>
                          </>
                        )}
                      </p>
                    </div>

                    {/* Date & Time + Host */}
                    <div className="mt-3.5">
                      <p className="text-[15px] font-bold text-[#0F172A]">
                        {formatDateReadable(game.date)} •{" "}
                        {formatTimeRange(game.startHour, game.endHour)} WIB
                      </p>
                      <p className="mt-0.5 text-xs text-[#64748B]">
                        Booked by {game.host.fullName} •{" "}
                        {roleLabel(game.host.role)}
                      </p>
                      {game.notes && (
                        <p className="mt-2 line-clamp-2 text-xs text-[#475569]">
                          {game.notes}
                        </p>
                      )}
                    </div>

                    <div className="my-4 h-px w-full bg-[#F1F5F9]" />

                    {/* Participants Avatar Stack (Unlimited Cap) */}
                    <div className="flex items-center gap-2.5">
                      <div className="flex -space-x-1.5">
                        {firstTwo.map((p, idx) => (
                          <span
                            key={p.id}
                            className={`inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-white text-[10px] font-bold ${
                              idx === 0
                                ? "bg-[#0091D7] text-white"
                                : "bg-[#F8B133] text-[#0F172A]"
                            }`}
                          >
                            {getInitials(p.fullName)}
                          </span>
                        ))}
                        {extraCount > 0 && (
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#0F172A] text-[10px] font-bold text-white">
                            +{extraCount}
                          </span>
                        )}
                        {game.participants.length === 0 && (
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#F1F5F9] text-[#64748B]">
                            <Users className="h-3 w-3" />
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs text-[#475569]">
                        {namesSummary}
                      </p>
                    </div>
                  </div>

                  {/* Adaptive Bottom Action Button */}
                  <div className="mt-5">
                    {game.isHost ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0091D7]">
                          <Check className="h-3.5 w-3.5" />
                          Hosted by You
                        </span>
                        <button
                          type="button"
                          disabled={actionLoadingId === game.id}
                          onClick={() => {
                            setActionError(null);
                            setConfirmActionGame(game);
                          }}
                          className="border border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200 rounded-full px-4 py-1.5 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                        >
                          {actionLoadingId === game.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <X className="h-3.5 w-3.5" />
                          )}
                          Cancel Booking
                        </button>
                      </div>
                    ) : game.hasJoined ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0091D7]">
                          <Check className="h-3.5 w-3.5" />
                          Joined
                        </span>
                        <button
                          type="button"
                          disabled={actionLoadingId === game.id}
                          onClick={() => {
                            setActionError(null);
                            setConfirmActionGame(game);
                          }}
                          className="border border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200 rounded-full px-4 py-1.5 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                        >
                          {actionLoadingId === game.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <LogOut className="h-3.5 w-3.5" />
                          )}
                          Leave Game
                        </button>
                      </div>
                    ) : game.visibility === "OPEN_ALL" ? (
                      <button
                        type="button"
                        disabled={joiningId === game.id}
                        onClick={() => handleOpenJoin(game)}
                        className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0091D7] text-xs font-semibold text-white transition-colors hover:bg-[#0077B3] disabled:opacity-60"
                      >
                        {joiningId === game.id && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        )}
                        Join Game
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleOpenJoin(game)}
                        className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#0091D7] hover:text-[#0091D7]"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        Join via Link or Code
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>

      <JoinRestrictedGameModal
        game={modalGame}
        onClose={() => setModalGame(null)}
        onJoined={(gameId, joinCode) => markJoinedLocally(gameId, joinCode)}
      />

      {confirmActionGame && (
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
                  {confirmActionGame.isHost
                    ? "Cancel Booking?"
                    : "Leave Game Session?"}
                </h2>
                <p className="mt-1 text-xs text-[#64748B]">
                  {confirmActionGame.isHost
                    ? "Cancelling this reservation immediately releases the Multipurpose Hall time slot so other BINUSIANs can book it."
                    : "You will be removed from this session's participant list, freeing up your spot for other BINUSIANs."}
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs">
              <p className="font-bold text-[#0F172A]">
                {confirmActionGame.court.name} •{" "}
                {formatTimeRange(
                  confirmActionGame.startHour,
                  confirmActionGame.endHour
                )}{" "}
                WIB
              </p>
              <p className="mt-0.5 text-[#64748B]">
                {formatDateReadable(confirmActionGame.date)} • Hosted by{" "}
                {confirmActionGame.host.fullName}
              </p>
            </div>

            {actionError && (
              <p
                role="alert"
                className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
              >
                {actionError}
              </p>
            )}

            <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmActionGame(null)}
                className="h-10 w-full cursor-pointer rounded-full border border-[#CBD5E1] bg-white px-5 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] sm:w-auto"
              >
                Keep Session
              </button>
              <button
                type="button"
                disabled={actionLoadingId === confirmActionGame.id}
                onClick={handleConfirmLeaveOrCancel}
                className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-red-600 px-5 text-xs font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-60 sm:w-auto"
              >
                {actionLoadingId === confirmActionGame.id && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                {confirmActionGame.isHost
                  ? "Yes, Cancel Booking"
                  : "Yes, Leave Game"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
