import React from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { getJakartaNow } from "@/lib/hall";
import { HistoryClient, type MyBookingItem } from "@/components/HistoryClient";

export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login?redirect=/history");
  }
  if (session.role === "ADMIN") {
    redirect("/admin");
  }

  const { dateStr: todayWIB, hour: currentHourWIB } = getJakartaNow();

  const bookings = await prisma.booking.findMany({
    where: {
      OR: [
        { userId: session.userId },
        { participants: { some: { userId: session.userId } } },
      ],
    },
    include: {
      court: { select: { id: true, slug: true, name: true, sportType: true } },
      user: { select: { id: true, fullName: true, binusId: true, role: true } },
      participants: {
        orderBy: { joinedAt: "asc" },
        include: {
          user: { select: { id: true, fullName: true, binusId: true } },
        },
      },
    },
    orderBy: [{ date: "desc" }, { startHour: "desc" }],
  });

  const formatted: MyBookingItem[] = bookings.map((b) => {
    const isHost = b.userId === session.userId;
    const isUpcoming =
      b.status === "CONFIRMED" &&
      (b.date > todayWIB ||
        (b.date === todayWIB && b.endHour > currentHourWIB));

    return {
      id: b.id,
      bookingCode: b.bookingCode,
      joinCode: b.joinCode,
      date: b.date,
      startHour: b.startHour,
      endHour: b.endHour,
      purpose: b.purpose,
      visibility: b.visibility,
      notes: b.notes,
      status: b.status,
      isHost,
      isUpcoming,
      court: b.court,
      host: b.user,
      participants: b.participants.map((p) => ({
        id: p.user.id,
        fullName: p.user.fullName,
        binusId: p.user.binusId,
      })),
    };
  });

  const upcoming = formatted
    .filter((b) => b.isUpcoming)
    .sort((a, b) =>
      a.date === b.date ? a.startHour - b.startHour : a.date.localeCompare(b.date)
    );
  const past = formatted.filter((b) => !b.isUpcoming);

  return (
    <HistoryClient
      session={session}
      initialUpcoming={upcoming}
      initialPast={past}
    />
  );
}
