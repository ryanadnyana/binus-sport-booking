"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  CalendarClock,
  Check,
  CheckCircle2,
  Loader2,
  LogOut,
  Plus,
  Search,
  ShieldCheck,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import {
  COURTS_META,
  formatDateReadable,
  formatHour,
  formatTimeRange,
  getJakartaNow,
  purposeLabel,
} from "@/lib/hall";
import type { SessionUser } from "@/lib/auth";

export interface AdminCourtRow {
  id: string;
  slug: string;
  name: string;
  sportType: string;
  isActive: boolean;
}

export interface AdminBookingRow {
  id: string;
  bookingCode: string;
  joinCode: string;
  date: string;
  startHour: number;
  endHour: number;
  purpose: string;
  visibility: string;
  notes: string | null;
  status: "CONFIRMED" | "CANCELLED" | "COMPLETED";
  court: {
    id: string;
    slug: string;
    name: string;
    sportType: string;
  };
  user: {
    id: string;
    fullName: string;
    binusId: string;
    role: string;
  };
  participantCount: number;
}

export interface AdminKpis {
  todaySessions: number;
  upcomingBookings: number;
  totalUsers: number;
  activeCourts: number;
  totalCourts: number;
}

interface AdminDashboardClientProps {
  session: SessionUser;
  initialKpis: AdminKpis;
  initialCourts: AdminCourtRow[];
  initialBookings: AdminBookingRow[];
}

export function AdminDashboardClient({
  session,
  initialKpis,
  initialCourts,
  initialBookings,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [kpis, setKpis] = useState<AdminKpis>(initialKpis);
  const [courts, setCourts] = useState<AdminCourtRow[]>(initialCourts);
  const [bookings, setBookings] = useState<AdminBookingRow[]>(initialBookings);
  const [signingOut, setSigningOut] = useState(false);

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

  // Filters
  const [dateFilter, setDateFilter] = useState("");
  const [courtFilter, setCourtFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);
  const [busyCourtId, setBusyCourtId] = useState<string | null>(null);

  // Block Schedule Modal
  const [blockOpen, setBlockOpen] = useState(false);
  const [blockCourt, setBlockCourt] = useState("basketball");
  const [blockDate, setBlockDate] = useState(getJakartaNow().dateStr);
  const [blockStart, setBlockStart] = useState(8);
  const [blockEnd, setBlockEnd] = useState(12);
  const [blockPurpose, setBlockPurpose] = useState<
    "ACADEMIC" | "STUDENT_ACTIVITY" | "EXTRACURRICULAR"
  >("ACADEMIC");
  const [blockReason, setBlockReason] = useState("");
  const [blockError, setBlockError] = useState<string | null>(null);
  const [blockSaving, setBlockSaving] = useState(false);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings.filter((b) => {
      if (dateFilter && b.date !== dateFilter) return false;
      if (courtFilter !== "all" && b.court.slug !== courtFilter) return false;
      if (statusFilter !== "ALL" && b.status !== statusFilter) return false;
      if (q) {
        const hay = `${b.bookingCode} ${b.joinCode} ${b.user.fullName} ${b.user.binusId} ${b.notes ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bookings, dateFilter, courtFilter, statusFilter, searchQuery]);

  async function refreshDashboard() {
    const res = await fetch("/api/admin/dashboard");
    if (!res.ok) return;
    const data = await res.json();
    setKpis(data.kpis);
    setCourts(data.courts);
    setBookings(data.bookings);
  }

  async function handleUpdateBookingStatus(
    bookingId: string,
    nextStatus: "COMPLETED" | "CANCELLED"
  ) {
    if (
      nextStatus === "CANCELLED" &&
      !window.confirm(
        "Cancel this reservation and release the Multipurpose Hall slot?"
      )
    ) {
      return;
    }

    setBusyBookingId(bookingId);
    try {
      const res = await fetch(`/api/admin/bookings/${bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        await refreshDashboard();
      }
    } finally {
      setBusyBookingId(null);
    }
  }

  async function handleToggleCourt(court: AdminCourtRow) {
    setBusyCourtId(court.id);
    try {
      const res = await fetch(`/api/admin/courts/${court.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !court.isActive }),
      });
      if (res.ok) {
        await refreshDashboard();
      }
    } finally {
      setBusyCourtId(null);
    }
  }

  async function handleBlockSchedule(e: React.FormEvent) {
    e.preventDefault();
    setBlockError(null);
    setBlockSaving(true);

    try {
      const res = await fetch("/api/admin/bookings/block", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courtSlug: blockCourt,
          date: blockDate,
          startHour: blockStart,
          endHour: blockEnd,
          purpose: blockPurpose,
          notes: blockReason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBlockError(data.error || "Unable to block schedule.");
        setBlockSaving(false);
        return;
      }

      setBlockReason("");
      setBlockSaving(false);
      setBlockOpen(false);
      await refreshDashboard();
    } catch {
      setBlockError("Network error. Please try again.");
      setBlockSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24 md:pb-16">
      <Navbar session={session} />

      <main className="mx-auto max-w-7xl space-y-7 px-4 pt-3 sm:px-8">
        {/* Header Row */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#0091D7]" />
              Facility Administrator Portal
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
              BINUS @Malang Multipurpose Hall Control
            </h1>
            <p className="mt-1 text-sm text-[#64748B]">
              Monitor reservations, block official campus events, and manage
              court operational status.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => {
                setBlockError(null);
                setBlockOpen(true);
              }}
              className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0091D7] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#0077B3] sm:w-fit"
            >
              <Plus className="h-4 w-4" />
              Block Hall Schedule
            </button>

            <button
              type="button"
              disabled={signingOut}
              onClick={handleSignOut}
              className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-red-200 bg-red-50/70 px-5 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-100/80 disabled:opacity-60 sm:w-fit"
            >
              {signingOut ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogOut className="h-4 w-4" />
              )}
              Sign Out
            </button>
          </div>
        </div>

        {/* 4-Card KPI Summary Strip */}
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between text-[#64748B]">
              <span className="text-xs font-semibold">
                Today&apos;s Hall Sessions
              </span>
              <Activity className="h-4 w-4 text-[#0091D7]" />
            </div>
            <p className="mt-2 text-3xl font-bold text-[#0F172A]">
              {kpis.todaySessions}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between text-[#64748B]">
              <span className="text-xs font-semibold">
                Upcoming Reservations
              </span>
              <CalendarClock className="h-4 w-4 text-[#F8B133]" />
            </div>
            <p className="mt-2 text-3xl font-bold text-[#0F172A]">
              {kpis.upcomingBookings}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between text-[#64748B]">
              <span className="text-xs font-semibold">
                Registered BINUSIANs
              </span>
              <Users className="h-4 w-4 text-[#0091D7]" />
            </div>
            <p className="mt-2 text-3xl font-bold text-[#0F172A]">
              {kpis.totalUsers}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between text-[#64748B]">
              <span className="text-xs font-semibold">Operational Courts</span>
              <CheckCircle2 className="h-4 w-4 text-[#4F795B]" />
            </div>
            <p className="mt-2 text-3xl font-bold text-[#0F172A]">
              {kpis.activeCourts}{" "}
              <span className="text-base font-medium text-[#94A3B8]">
                / {kpis.totalCourts}
              </span>
            </p>
          </div>
        </section>

        {/* Multipurpose Hall 5-Court Status Control */}
        <section className="rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">
                Multipurpose Hall Court Status Control
              </h2>
              <p className="text-xs text-[#64748B]">
                Toggle individual sport zones between Operational and Maintenance.
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {courts.map((court) => (
              <div
                key={court.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
              >
                <div>
                  <p
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${
                      court.isActive ? "text-[#4F795B]" : "text-[#64748B]"
                    }`}
                  >
                    {court.isActive ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Wrench className="h-3.5 w-3.5" />
                    )}
                    {court.isActive ? "Operational" : "Maintenance"}
                  </p>
                  <p className="mt-1.5 text-sm font-bold text-[#0F172A]">
                    {court.name}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={busyCourtId === court.id}
                  onClick={() => handleToggleCourt(court)}
                  className="mt-4 inline-flex h-8 w-full cursor-pointer items-center justify-center rounded-full border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#0091D7] hover:text-[#0091D7] disabled:opacity-50"
                >
                  {busyCourtId === court.id
                    ? "Updating..."
                    : court.isActive
                      ? "Set Maintenance"
                      : "Set Operational"}
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Schedule & Reservation Management */}
        <section className="rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <h2 className="text-base font-bold text-[#0F172A]">
              Schedule & Reservation Management ({filteredBookings.length})
            </h2>

            {/* Filter Controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
                <input
                  type="text"
                  placeholder="Search ID, Name, or NIM..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-9 w-52 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] pl-8 pr-3 text-xs text-[#0F172A] outline-none focus:border-[#0091D7] focus:bg-white"
                />
              </div>

              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                aria-label="Filter by date"
                className="h-9 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs text-[#0F172A] outline-none focus:border-[#0091D7]"
              />

              <select
                value={courtFilter}
                onChange={(e) => setCourtFilter(e.target.value)}
                aria-label="Filter by court"
                className="h-9 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-medium text-[#0F172A] outline-none focus:border-[#0091D7]"
              >
                <option value="all">All Courts</option>
                {COURTS_META.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] p-1">
                {["ALL", "CONFIRMED", "COMPLETED", "CANCELLED"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      statusFilter === st
                        ? "bg-[#0091D7] text-white"
                        : "text-[#64748B] hover:text-[#0F172A]"
                    }`}
                  >
                    {st === "ALL"
                      ? "All"
                      : st.charAt(0) + st.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Desktop Table */}
          <div className="mt-5 hidden overflow-x-auto lg:block">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                  <th className="py-3 pr-4 font-semibold">Booking ID</th>
                  <th className="py-3 pr-4 font-semibold">Date & Time</th>
                  <th className="py-3 pr-4 font-semibold">Court</th>
                  <th className="py-3 pr-4 font-semibold">Booked By</th>
                  <th className="py-3 pr-4 font-semibold">Purpose & Notes</th>
                  <th className="py-3 pr-4 font-semibold">Join Code</th>
                  <th className="py-3 pr-4 font-semibold">Status</th>
                  <th className="py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {filteredBookings.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-10 text-center text-sm text-[#64748B]"
                    >
                      No reservations match the current filters.
                    </td>
                  </tr>
                ) : (
                  filteredBookings.map((b) => (
                    <tr key={b.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3.5 pr-4 font-mono font-bold text-[#0091D7]">
                        {b.bookingCode}
                      </td>
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-[#0F172A]">
                          {formatDateReadable(b.date)}
                        </p>
                        <p className="text-[#64748B]">
                          {formatTimeRange(b.startHour, b.endHour)} WIB
                        </p>
                      </td>
                      <td className="py-3.5 pr-4 font-bold text-[#0F172A]">
                        {b.court.name}
                      </td>
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-[#0F172A]">
                          {b.user.fullName}
                        </p>
                        <p className="text-[#64748B]">
                          {b.user.binusId} • {b.participantCount} joined
                        </p>
                      </td>
                      <td className="max-w-[200px] py-3.5 pr-4">
                        <p className="font-medium text-[#0F172A]">
                          {purposeLabel(b.purpose)}
                        </p>
                        {b.notes && (
                          <p className="truncate text-[#64748B]">{b.notes}</p>
                        )}
                      </td>
                      <td className="py-3.5 pr-4 font-mono font-semibold text-[#475569]">
                        {b.joinCode}
                      </td>
                      <td className="py-3.5 pr-4">
                        <span
                          className={`text-xs font-semibold ${
                            b.status === "CONFIRMED"
                              ? "text-[#0F172A]"
                              : b.status === "COMPLETED"
                                ? "text-[#4F795B]"
                                : "text-[#64748B]"
                          }`}
                        >
                          {b.status === "CONFIRMED"
                            ? "Confirmed"
                            : b.status === "COMPLETED"
                              ? "Completed"
                              : "Cancelled"}
                        </span>
                      </td>
                      <td className="py-3.5 text-right">
                        {b.status === "CONFIRMED" ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busyBookingId === b.id}
                              onClick={() =>
                                handleUpdateBookingStatus(b.id, "COMPLETED")
                              }
                              className="cursor-pointer rounded-full border border-[#0091D7]/25 bg-[#0091D7]/10 px-3 py-1 text-[11px] font-semibold text-[#0091D7] transition-colors hover:bg-[#0091D7] hover:text-white disabled:opacity-50"
                            >
                              Complete
                            </button>
                            <button
                              type="button"
                              disabled={busyBookingId === b.id}
                              onClick={() =>
                                handleUpdateBookingStatus(b.id, "CANCELLED")
                              }
                              className="cursor-pointer rounded-full border border-red-200 bg-white px-3 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <span className="text-[#94A3B8]">—</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="mt-4 space-y-3 lg:hidden">
            {filteredBookings.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#64748B]">
                No reservations match the current filters.
              </p>
            ) : (
              filteredBookings.map((b) => (
                <div
                  key={b.id}
                  className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-[#0091D7]">
                      {b.bookingCode}
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        b.status === "CONFIRMED"
                          ? "text-[#0F172A]"
                          : b.status === "COMPLETED"
                            ? "text-[#4F795B]"
                            : "text-[#64748B]"
                      }`}
                    >
                      {b.status === "CONFIRMED"
                        ? "Confirmed"
                        : b.status === "COMPLETED"
                          ? "Completed"
                          : "Cancelled"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-[#0F172A]">
                    {b.court.name}
                  </p>
                  <p className="text-[#475569]">
                    {formatDateReadable(b.date)} •{" "}
                    {formatTimeRange(b.startHour, b.endHour)} WIB
                  </p>
                  <p className="mt-1 text-[#64748B]">
                    {b.user.fullName} ({b.user.binusId}) • Code:{" "}
                    <span className="font-mono font-semibold text-[#0F172A]">
                      {b.joinCode}
                    </span>
                  </p>

                  {b.status === "CONFIRMED" && (
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        disabled={busyBookingId === b.id}
                        onClick={() =>
                          handleUpdateBookingStatus(b.id, "COMPLETED")
                        }
                        className="h-8 flex-1 cursor-pointer rounded-full border border-[#0091D7]/25 bg-[#0091D7]/10 font-semibold text-[#0091D7]"
                      >
                        Complete
                      </button>
                      <button
                        type="button"
                        disabled={busyBookingId === b.id}
                        onClick={() =>
                          handleUpdateBookingStatus(b.id, "CANCELLED")
                        }
                        className="h-8 flex-1 cursor-pointer rounded-full border border-red-200 bg-white font-semibold text-red-600"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
      </main>

      {/* Block Hall Schedule Modal */}
      {blockOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-[460px] rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-xl sm:p-7">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#0F172A]">
                  Block Hall Schedule
                </h2>
                <p className="text-xs text-[#64748B]">
                  Reserve Multipurpose Hall hours for official campus events or
                  maintenance.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBlockOpen(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleBlockSchedule} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                    Court Zone
                  </label>
                  <select
                    value={blockCourt}
                    onChange={(e) => setBlockCourt(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-sm text-[#0F172A] outline-none focus:border-[#0091D7]"
                  >
                    {COURTS_META.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={blockDate}
                    onChange={(e) => setBlockDate(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-sm text-[#0F172A] outline-none focus:border-[#0091D7]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                    Start Hour
                  </label>
                  <select
                    value={blockStart}
                    onChange={(e) => setBlockStart(Number(e.target.value))}
                    className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-sm text-[#0F172A] outline-none focus:border-[#0091D7]"
                  >
                    {Array.from({ length: 13 }, (_, i) => i + 6).map((h) => (
                      <option key={h} value={h}>
                        {formatHour(h)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                    End Hour
                  </label>
                  <select
                    value={blockEnd}
                    onChange={(e) => setBlockEnd(Number(e.target.value))}
                    className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-sm text-[#0F172A] outline-none focus:border-[#0091D7]"
                  >
                    {Array.from({ length: 13 }, (_, i) => i + 7).map((h) => (
                      <option key={h} value={h}>
                        {formatHour(h)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                  Category
                </label>
                <div className="flex gap-2">
                  {(
                    [
                      { key: "ACADEMIC", label: "Academic" },
                      { key: "STUDENT_ACTIVITY", label: "Campus Event" },
                      { key: "EXTRACURRICULAR", label: "Maintenance" },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setBlockPurpose(item.key)}
                      className={`h-8 flex-1 cursor-pointer rounded-full text-xs font-semibold ${
                        blockPurpose === item.key
                          ? "bg-[#0091D7] text-white"
                          : "border border-[#E2E8F0] bg-white text-[#475569]"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                  Event / Maintenance Description
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. PORSINARA Opening Ceremony / Floor Waxing"
                  value={blockReason}
                  onChange={(e) => setBlockReason(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-sm text-[#0F172A] outline-none focus:border-[#0091D7] focus:bg-white"
                />
              </div>

              {blockError && (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {blockError}
                </p>
              )}

              <button
                type="submit"
                disabled={blockSaving}
                className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0091D7] text-sm font-semibold text-white hover:bg-[#0077B3] disabled:opacity-60"
              >
                {blockSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                Lock Multipurpose Hall Schedule
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
