import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle, CheckCircle2, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";
import { formatDateReadable, formatTimeRange, roleLabel } from "@/lib/hall";

export const dynamic = "force-dynamic";

export default async function JoinByCodePage(props: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await props.params;
  const normalizedCode = decodeURIComponent(code).trim().toUpperCase();
  const session = await getServerSession();

  if (!session) {
    redirect(`/login?redirect=${encodeURIComponent(`/join/${normalizedCode}`)}`);
  }
  if (session.role === "ADMIN") {
    redirect("/admin");
  }

  const booking = await prisma.booking.findFirst({
    where: {
      joinCode: { equals: normalizedCode, mode: "insensitive" },
      status: "CONFIRMED",
    },
    include: {
      court: { select: { name: true, slug: true } },
      user: { select: { id: true, fullName: true, role: true } },
      participants: {
        include: { user: { select: { id: true, fullName: true } } },
      },
    },
  });

  if (!booking) {
    return (
      <div className="min-h-screen bg-[#F8FAFC]">
        <Navbar session={session} />
        <main className="mx-auto flex max-w-lg flex-col items-center px-4 py-16 text-center">
          <div className="w-full rounded-3xl border border-[#E2E8F0] bg-white p-8 shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-xl font-bold text-[#0F172A]">
              Invite Link Not Found
            </h1>
            <p className="mt-1.5 text-sm text-[#64748B]">
              The join code <span className="font-bold text-[#0F172A]">{normalizedCode}</span> is
              invalid or this session has already been cancelled.
            </p>
            <Link
              href="/home"
              className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-full bg-[#0091D7] text-sm font-semibold text-white hover:bg-[#0077B3]"
            >
              Back to Sports Hub
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // Direct invite link admits the authenticated user automatically (idempotent upsert)
  await prisma.gameParticipant.upsert({
    where: {
      bookingId_userId: {
        bookingId: booking.id,
        userId: session.userId,
      },
    },
    update: {},
    create: {
      bookingId: booking.id,
      userId: session.userId,
    },
  });

  const participantCount =
    booking.participants.some((p) => p.userId === session.userId)
      ? booking.participants.length
      : booking.participants.length + 1;

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <Navbar session={session} />
      <main className="mx-auto flex max-w-lg flex-col items-center px-4 py-16">
        <div className="w-full rounded-3xl border border-[#E2E8F0] bg-white p-8 text-center shadow-[0_12px_36px_rgba(15,23,42,0.06)]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#0091D7]/10 text-[#0091D7]">
            <CheckCircle2 className="h-6 w-6" />
          </div>

          <h1 className="mt-4 text-2xl font-bold tracking-tight text-[#0F172A]">
            You&apos;re in the Game!
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Your invite link was verified and you&apos;ve been added to this
            campus session.
          </p>

          <div className="mt-6 space-y-2.5 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-left text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#64748B]">Court</span>
              <span className="font-bold text-[#0F172A]">
                {booking.court.name}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#64748B]">Date & Time</span>
              <span className="font-semibold text-[#0F172A]">
                {formatDateReadable(booking.date)} •{" "}
                {formatTimeRange(booking.startHour, booking.endHour)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#64748B]">Host</span>
              <span className="font-semibold text-[#0F172A]">
                {booking.user.fullName} • {roleLabel(booking.user.role)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#64748B]">Participants</span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#0091D7]">
                <Users className="h-3.5 w-3.5" />
                {participantCount} joined
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            <Link
              href="/home"
              className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[#0091D7] text-sm font-semibold text-white transition-colors hover:bg-[#0077B3]"
            >
              Go to Sports Hub
            </Link>
            <Link
              href="/history"
              className="inline-flex h-10 w-full items-center justify-center rounded-full text-xs font-semibold text-[#64748B] hover:text-[#0F172A]"
            >
              View My Bookings
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
