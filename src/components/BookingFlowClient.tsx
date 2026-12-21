"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  GripHorizontal,
  Loader2,
  Lock,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import {
  BookingConfirmedModal,
  type ConfirmedBookingData,
} from "@/components/BookingConfirmedModal";
import {
  COURTS_META,
  formatDateReadable,
  formatHour,
  formatTimeRange,
  getUpcomingDates,
} from "@/lib/hall";
import type { SessionUser } from "@/lib/auth";

const SpatialHallMap3D = dynamic(
  () =>
    import("@/components/SpatialHallMap3D").then((mod) => mod.SpatialHallMap3D),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#F8FAFC]">
        <div className="flex flex-col items-center gap-2.5">
          <Loader2 className="h-7 w-7 animate-spin text-[#0091D7]" />
          <p className="text-xs font-medium text-[#64748B]">
            Loading 3D Multipurpose Hall...
          </p>
        </div>
      </div>
    ),
  }
);

const OrthographicCourtSVG = dynamic(
  () =>
    import("@/components/OrthographicCourtSVG").then(
      (mod) => mod.OrthographicCourtSVG
    ),
  {
    ssr: false,
    loading: () => (
      <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-3.5 shadow-xs">
        <div className="flex aspect-[16/10] w-full items-center justify-center rounded-xl bg-[#EEF2F6]">
          <Loader2 className="h-6 w-6 animate-spin text-[#0091D7]" />
        </div>
      </div>
    ),
  }
);

interface SlotAvailability {
  hour: number;
  status: "AVAILABLE" | "LOCKED" | "PASSED";
  occupiedByCourt: string | null;
  occupiedByUser: string | null;
  bookingCode: string | null;
}

interface BookingFlowClientProps {
  session: SessionUser;
}

export function BookingFlowClient({ session }: BookingFlowClientProps) {
  const upcomingDates = useMemo(() => getUpcomingDates(7), []);
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedSlug, setSelectedSlug] = useState<string>("basketball");
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);

  // Draggable floating court info card state (Desktop Step 1)
  const cardRef = useRef<HTMLElement | null>(null);
  const [cardOffset, setCardOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [isDraggingCard, setIsDraggingCard] = useState(false);
  const dragCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      dragCleanupRef.current?.();
    };
  }, []);

  function handleCardPointerDown(e: React.PointerEvent<HTMLElement>) {
    if (e.button !== 0) return;
    const cardEl = cardRef.current;
    if (!cardEl) return;

    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const startOffsetX = cardOffset.x;
    const startOffsetY = cardOffset.y;

    const rect = cardEl.getBoundingClientRect();
    const baseLeft = rect.left - startOffsetX;
    const baseTop = rect.top - startOffsetY;
    const cardWidth = rect.width;
    const cardHeight = rect.height;

    const safeMargin = 16;
    const safeTop = Math.min(136, baseTop);

    setIsDraggingCard(true);

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const nextX = startOffsetX + (moveEvent.clientX - startX);
      const nextY = startOffsetY + (moveEvent.clientY - startY);

      const minX = safeMargin - baseLeft;
      const maxX = Math.max(
        window.innerWidth - safeMargin - cardWidth - baseLeft,
        minX
      );
      const minY = safeTop - baseTop;
      const maxY = Math.max(
        window.innerHeight - safeMargin - cardHeight - baseTop,
        minY
      );

      setCardOffset({
        x: Math.min(Math.max(nextX, minX), maxX),
        y: Math.min(Math.max(nextY, minY), maxY),
      });
    };

    const cleanup = () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", cleanup);
      window.removeEventListener("pointercancel", cleanup);
      dragCleanupRef.current = null;
      setIsDraggingCard(false);
    };

    dragCleanupRef.current?.();
    dragCleanupRef.current = cleanup;
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", cleanup);
    window.addEventListener("pointercancel", cleanup);
  }

  // Step 2 states
  const [selectedDate, setSelectedDate] = useState<string>(
    upcomingDates[0]?.dateStr ?? ""
  );
  const [slots, setSlots] = useState<SlotAvailability[]>([]);
  const [loadingSlots, setLoadingSlots] = useState<boolean>(false);
  const [selectedHours, setSelectedHours] = useState<number[]>([]);
  const [purpose, setPurpose] = useState<
    "ACADEMIC" | "STUDENT_ACTIVITY" | "EXTRACURRICULAR"
  >("STUDENT_ACTIVITY");
  const [visibility, setVisibility] = useState<
    "OPEN_ALL" | "LINK_CODE" | "INVITE_ONLY"
  >("OPEN_ALL");
  const [notes, setNotes] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] =
    useState<ConfirmedBookingData | null>(null);

  const displayedCourtSlug = hoveredSlug || selectedSlug;
  const displayedCourt =
    COURTS_META.find((c) => c.slug === displayedCourtSlug) ?? COURTS_META[0];
  const selectedCourt =
    COURTS_META.find((c) => c.slug === selectedSlug) ?? COURTS_META[0];

  useEffect(() => {
    if (step !== 2 || !selectedDate) return;
    let cancelled = false;
    setLoadingSlots(true);
    setSelectedHours([]);
    setSubmitError(null);

    fetch(`/api/availability?date=${encodeURIComponent(selectedDate)}`)
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled && Array.isArray(data.slots)) {
          setSlots(data.slots);
        }
      })
      .catch(() => {
        if (!cancelled) setSlots([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingSlots(false);
      });

    return () => {
      cancelled = true;
    };
  }, [step, selectedDate]);

  function handleSlotClick(hour: number) {
    setSubmitError(null);
    setSelectedHours((prev) => {
      if (prev.includes(hour)) {
        return prev.filter((h) => h !== hour).sort((a, b) => a - b);
      }
      if (prev.length === 0) {
        return [hour];
      }
      if (prev.length === 1) {
        const diff = Math.abs(hour - prev[0]);
        if (diff === 1) {
          return [prev[0], hour].sort((a, b) => a - b);
        }
        return [hour];
      }
      return [hour];
    });
  }

  async function handleConfirmBooking() {
    if (selectedHours.length === 0) {
      setSubmitError("Please select 1 or 2 consecutive time slots.");
      return;
    }

    const startHour = selectedHours[0];
    const endHour = selectedHours[selectedHours.length - 1] + 1;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courtSlug: selectedCourt.slug,
          date: selectedDate,
          startHour,
          endHour,
          purpose,
          visibility,
          notes,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setSubmitError(
          data.error || "Unable to complete booking. Please try another slot."
        );
        setSubmitting(false);
        return;
      }

      setConfirmedBooking({
        bookingCode: data.booking.bookingCode,
        courtName: data.booking.court.name,
        date: data.booking.date,
        startHour: data.booking.startHour,
        endHour: data.booking.endHour,
        visibility: data.booking.visibility,
        joinCode: data.booking.joinCode,
      });
      setSubmitting(false);
    } catch {
      setSubmitError("Network error. Please try again.");
      setSubmitting(false);
    }
  }

  const stepIndicator = (
    <div className="inline-flex h-12 items-center gap-3 rounded-full border border-[#E2E8F0] bg-white px-4 shadow-[0_6px_20px_rgba(15,23,42,0.06)]">
      <button
        type="button"
        onClick={() => setStep(1)}
        className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
          step === 1
            ? "bg-[#F8B133]/20 text-[#0F172A]"
            : "text-[#64748B] hover:text-[#0F172A]"
        }`}
      >
        1. Select Court
      </button>
      <span className="text-xs text-[#94A3B8]">→</span>
      <span
        className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
          step === 2 ? "bg-[#F8B133]/20 text-[#0F172A]" : "text-[#64748B]"
        }`}
      >
        2. Schedule & Access
      </span>
    </div>
  );

  const selectedStart = selectedHours[0];
  const selectedEnd =
    selectedHours.length > 0
      ? selectedHours[selectedHours.length - 1] + 1
      : null;

  /* ================= STEP 1: FULL-BLEED 03a DESKTOP & M03a MOBILE ================= */
  if (step === 1) {
    return (
      <div className="relative min-h-screen bg-[#F8FAFC]">
        {/* Desktop Full-Bleed 100vw x 100dvh Spatial Canvas matching FigCraft 03a */}
        <div className="relative hidden h-[100dvh] w-full overflow-hidden bg-[#F8FAFC] md:block">
          {/* Top Floating Navbar Overlay */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-30">
            <div className="pointer-events-auto">
              <Navbar session={session} centerSlot={stepIndicator} />
            </div>

            {/* Centered Unified Floating Sport Pill Bar directly under top stepper */}
            <div className="mt-1 flex justify-center">
              <div
                className="pointer-events-auto flex items-center gap-1 rounded-full border border-slate-200/80 bg-white p-1.5 shadow-sm"
                onMouseLeave={() => setHoveredSlug(null)}
              >
                {COURTS_META.map((c) => {
                  const active = c.slug === selectedSlug;
                  return (
                    <button
                      key={c.slug}
                      type="button"
                      onMouseEnter={() => setHoveredSlug(c.slug)}
                      onFocus={() => setHoveredSlug(c.slug)}
                      onBlur={() => setHoveredSlug(null)}
                      onClick={() => setSelectedSlug(c.slug)}
                      className={`h-8 cursor-pointer rounded-full px-4 text-xs font-semibold transition-colors ${
                        active
                          ? "bg-[#0091D7] text-white"
                          : "text-[#64748B] hover:text-[#0F172A]"
                      }`}
                    >
                      {c.shortName}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Full-Bleed 3D Multipurpose Hall Scene (100vw x 100dvh, zero border/box/legend) */}
          <div className="absolute inset-0 h-full w-full">
            <SpatialHallMap3D
              selectedSlug={selectedSlug}
              hoveredSlug={hoveredSlug}
              onHoverSlug={setHoveredSlug}
              onSelectAndAdvance={(slug) => {
                setSelectedSlug(slug);
                setHoveredSlug(null);
                setStep(2);
              }}
            />
          </div>

          {/* Floating Right-Hand Draggable Court Action Card */}
          <div className="pointer-events-none absolute right-8 top-1/2 z-20 -translate-y-1/2">
            <aside
              ref={cardRef}
              onPointerDown={handleCardPointerDown}
              style={{
                transform: `translate3d(${cardOffset.x}px, ${cardOffset.y}px, 0)`,
              }}
              className={`pointer-events-auto w-[300px] select-none rounded-2xl border border-[#E2E8F0] bg-white/95 p-5 backdrop-blur-md will-change-transform ${
                isDraggingCard
                  ? "shadow-[0_20px_44px_rgba(15,23,42,0.16)]"
                  : "shadow-[0_14px_36px_rgba(15,23,42,0.10)]"
              }`}
            >
              <div className="-mx-2 -mt-1 flex cursor-grab items-start justify-between gap-2 rounded-xl px-2 py-1 active:cursor-grabbing">
                <div>
                  <h2 className="text-lg font-bold tracking-tight text-[#0F172A]">
                    {displayedCourt.name}
                  </h2>
                  <p className="mt-0.5 text-xs font-semibold text-[#4F795B]">
                    Available
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  title="Drag to move card"
                  className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#94A3B8] transition-colors hover:bg-[#F1F5F9] hover:text-[#64748B]"
                >
                  <GripHorizontal className="h-4 w-4" />
                </span>
              </div>

              <div className="my-4 h-px bg-[#E2E8F0]" />

              <p className="text-sm font-bold text-[#0F172A]">
                Open Today • 06:00 – 19:00 WIB
              </p>
              <p className="mt-0.5 text-xs text-[#64748B]">
                BINUS @Malang Hall (Max 2 hrs)
              </p>

              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedSlug(displayedCourt.slug);
                  setHoveredSlug(null);
                  setStep(2);
                }}
                className="mt-5 inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0091D7] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0077B3]"
              >
                Select Court & Choose Time
                <ArrowRight className="h-4 w-4" />
              </button>
            </aside>
          </div>
        </div>

        {/* Mobile M03a: Orthographic Top-Down SVG + 5 Tactile Court Buttons */}
        <div className="min-h-screen pb-24 md:hidden">
          <Navbar session={session} />
          <main className="mx-auto max-w-lg space-y-4 px-4 pt-2">
            <OrthographicCourtSVG selectedSlug={selectedSlug} />

            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold text-[#0F172A]">
                  Select Court Zone
                </span>
                <span className="text-[11px] text-[#64748B]">
                  Shared Hall Floor
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {COURTS_META.slice(0, 3).map((c) => {
                  const active = c.slug === selectedSlug;
                  return (
                    <button
                      key={c.slug}
                      type="button"
                      onClick={() => setSelectedSlug(c.slug)}
                      className={`cursor-pointer rounded-xl border px-2 py-3 text-center text-xs font-bold transition-colors ${
                        active
                          ? "border-[#F8B133] bg-[#F8B133] text-[#0F172A]"
                          : "border-[#E2E8F0] bg-white text-[#0F172A]"
                      }`}
                    >
                      {c.shortName}
                    </button>
                  );
                })}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {COURTS_META.slice(3).map((c) => {
                  const active = c.slug === selectedSlug;
                  return (
                    <button
                      key={c.slug}
                      type="button"
                      onClick={() => setSelectedSlug(c.slug)}
                      className={`cursor-pointer rounded-xl border px-2 py-3 text-center text-xs font-bold transition-colors ${
                        active
                          ? "border-[#F8B133] bg-[#F8B133] text-[#0F172A]"
                          : "border-[#E2E8F0] bg-white text-[#0F172A]"
                      }`}
                    >
                      {c.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#0F172A]">
                  {selectedCourt.name}
                </h2>
                <span className="text-xs font-semibold text-[#4F795B]">
                  Available
                </span>
              </div>
              <p className="mt-1 text-xs text-[#64748B]">
                Multipurpose Hall • 06:00 – 19:00 WIB • Max 2 hrs
              </p>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="mt-3.5 inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0091D7] text-sm font-semibold text-white"
              >
                Continue to Time Slot
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </main>
        </div>
      </div>
    );
  }

  /* ================= STEP 2: SCHEDULE & ACCESS (03b & M03b) ================= */
  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24 md:pb-16">
      <Navbar session={session} centerSlot={stepIndicator} />

      <main className="mx-auto max-w-7xl px-4 pt-2 sm:px-8">
        <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Column: Date, Time Slots, Purpose, Visibility & Notes */}
          <div className="space-y-6 lg:col-span-7">
            <div>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#64748B] transition-colors hover:text-[#0F172A]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Change Court
              </button>
              <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
                Book {selectedCourt.name}
              </h1>
            </div>

            <div className="h-px bg-[#E2E8F0]" />

            {/* Date Picker Strip */}
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#0F172A]">Date</h2>
                <span className="text-xs font-medium text-[#64748B]">
                  {upcomingDates[0]?.monthLabel}
                </span>
              </div>

              <div className="grid grid-cols-7 gap-2">
                {upcomingDates.map((d) => {
                  const active = d.dateStr === selectedDate;
                  return (
                    <button
                      key={d.dateStr}
                      type="button"
                      onClick={() => setSelectedDate(d.dateStr)}
                      className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border py-2.5 transition-colors ${
                        active
                          ? "border-[#F8B133] bg-[#F8B133] text-[#0F172A] shadow-xs"
                          : "border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#CBD5E1]"
                      }`}
                    >
                      <span
                        className={`text-[11px] font-medium ${
                          active ? "text-[#0F172A]" : "text-[#64748B]"
                        }`}
                      >
                        {d.weekday}
                      </span>
                      <span className="mt-0.5 text-sm font-bold">
                        {d.dayNum}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="h-px bg-[#E2E8F0]" />

            {/* Hourly Time Slots Grid (06:00 – 19:00, Max 2 Consecutive Hours) */}
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#0F172A]">
                  Time Slots (06:00 – 19:00 WIB)
                </h2>
                <span className="text-xs font-semibold text-[#0091D7]">
                  {selectedHours.length} / 2 hrs selected
                </span>
              </div>

              {loadingSlots ? (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-11 animate-pulse rounded-xl border border-[#E2E8F0] bg-white"
                    />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {slots.map((slot) => {
                    const isSelected = selectedHours.includes(slot.hour);
                    const isLocked = slot.status === "LOCKED";
                    const isPassed = slot.status === "PASSED";
                    const disabled = isLocked || isPassed;

                    return (
                      <button
                        key={slot.hour}
                        type="button"
                        disabled={disabled}
                        title={
                          isLocked && slot.occupiedByCourt
                            ? `Hall locked by ${slot.occupiedByCourt}`
                            : undefined
                        }
                        onClick={() => handleSlotClick(slot.hour)}
                        className={`flex h-11 items-center justify-center gap-1 rounded-xl border px-2 text-xs font-bold transition-colors ${
                          isSelected
                            ? "cursor-pointer border-[#F8B133] bg-[#F8B133] text-[#0F172A] shadow-xs"
                            : isLocked
                              ? "cursor-not-allowed border-[#BAE6FD] bg-[#E0F2FE] text-[#0369A1]"
                              : isPassed
                                ? "cursor-not-allowed border-[#E2E8F0] bg-[#F1F5F9] text-[#94A3B8]"
                                : "cursor-pointer border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#0091D7]"
                        }`}
                      >
                        {isLocked ? (
                          <>
                            <Lock className="h-3 w-3 shrink-0" />
                            <span>{formatHour(slot.hour)} (Locked)</span>
                          </>
                        ) : (
                          <span>
                            {formatHour(slot.hour)} –{" "}
                            {formatHour(slot.hour + 1)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] font-medium text-[#64748B]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs border border-[#CBD5E1] bg-white" />
                  Available
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#0F172A]">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#F8B133]" />
                  Selected
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#F1F5F9]" />
                  Passed
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#0369A1]">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#E0F2FE]" />
                  Hall Locked
                </span>
              </div>
            </div>

            <div className="h-px bg-[#E2E8F0]" />

            {/* Activity Purpose Pills */}
            <div>
              <h2 className="mb-2.5 text-sm font-bold text-[#0F172A]">
                Activity Purpose
              </h2>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { key: "ACADEMIC", label: "Academic" },
                    { key: "STUDENT_ACTIVITY", label: "Student Activity" },
                    { key: "EXTRACURRICULAR", label: "Extracurricular" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setPurpose(item.key)}
                    className={`h-9 cursor-pointer rounded-full px-4 text-xs font-semibold transition-colors ${
                      purpose === item.key
                        ? "bg-[#0091D7] text-white"
                        : "border border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Who Can Join This Game? Selector */}
            <div>
              <h2 className="mb-2.5 text-sm font-bold text-[#0F172A]">
                Who Can Join This Game?
              </h2>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { key: "OPEN_ALL", label: "Open to All" },
                    { key: "LINK_CODE", label: "Anyone with Link / Code" },
                    { key: "INVITE_ONLY", label: "Invite Only" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setVisibility(item.key)}
                    className={`h-9 cursor-pointer rounded-full px-4 text-xs font-semibold transition-colors ${
                      visibility === item.key
                        ? "bg-[#0091D7] text-white"
                        : "border border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-[#64748B]">
                All sessions appear in the Home lobby; private sessions require
                your invite link or auto-generated Join Code.
              </p>
            </div>

            {/* Optional Notes Input */}
            <div>
              <label
                htmlFor="booking-notes"
                className="mb-1.5 block text-xs font-semibold text-[#0F172A]"
              >
                Session Notes (Optional)
              </label>
              <input
                id="booking-notes"
                type="text"
                maxLength={240}
                placeholder="e.g. Friendly scrimmage, Computer Science Club"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm text-[#0F172A] outline-none transition-colors placeholder:text-[#94A3B8] focus:border-[#0091D7]"
              />
            </div>
          </div>

          {/* Right Column: Locked Static Player-POV Preview + Booking Summary */}
          <div className="lg:col-span-5">
            <div className="sticky top-24 space-y-5 rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-[0_8px_30px_rgba(15,23,42,0.05)]">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selectedCourt.povImage}
                  alt={`${selectedCourt.name} player perspective preview`}
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-[#0F172A] shadow-xs">
                  {selectedCourt.name}
                </span>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="absolute bottom-3 right-3 cursor-pointer rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-[#0F172A] shadow-xs transition-colors hover:bg-[#0091D7] hover:text-white"
                >
                  Change Court ↗
                </button>
              </div>

              <div>
                <h2 className="text-lg font-bold text-[#0F172A]">
                  Booking Summary
                </h2>

                <div className="mt-4 space-y-3 text-sm">
                  <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2.5">
                    <span className="text-[#64748B]">Facility</span>
                    <span className="font-bold text-[#0F172A]">
                      {selectedCourt.name}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2.5">
                    <span className="text-[#64748B]">Location</span>
                    <span className="font-semibold text-[#0F172A]">
                      BINUS @Malang Hall
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2.5">
                    <span className="text-[#64748B]">Date</span>
                    <span className="font-semibold text-[#0F172A]">
                      {formatDateReadable(selectedDate)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2.5">
                    <span className="text-[#64748B]">Time Slots</span>
                    {selectedStart !== undefined && selectedEnd !== null ? (
                      <span className="text-sm font-bold text-[#0F172A]">
                        {formatTimeRange(selectedStart, selectedEnd)} (
                        {selectedHours.length}{" "}
                        {selectedHours.length === 1 ? "hr" : "hrs"})
                      </span>
                    ) : (
                      <span className="text-xs text-[#94A3B8]">
                        Select 1–2 hrs
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2.5">
                    <span className="text-[#64748B]">Hall Lock Check</span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F795B]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Verified Available
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B]">Booked By</span>
                    <span className="font-semibold text-[#0F172A]">
                      {session.fullName}
                    </span>
                  </div>
                </div>
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {submitError}
                </div>
              )}

              <button
                type="button"
                disabled={submitting || selectedHours.length === 0}
                onClick={handleConfirmBooking}
                className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0091D7] text-sm font-semibold text-white transition-colors hover:bg-[#0077B3] disabled:cursor-not-allowed disabled:opacity-55"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Confirm Booking
              </button>
            </div>
          </div>
        </section>
      </main>

      <BookingConfirmedModal
        booking={confirmedBooking}
        onClose={() => setConfirmedBooking(null)}
      />
    </div>
  );
}
