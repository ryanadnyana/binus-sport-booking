import React from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { getJakartaNow } from "@/lib/hall";
import {
  AdminDashboardClient,
  type AdminBookingRow,
} from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login?mode=admin&redirect=/admin");
  }
  if (session.role !== "ADMIN") {
    redirect("/home");
  }

  const { dateStr: todayWIB, hour: currentHourWIB } = getJakartaNow();

  const [todaySessions, upcomingBookings, totalUsers, courts, bookings] =
    await Promise.all([
      prisma.booking.count({
        where: { date: todayWIB, status: "CONFIRMED" },
      }),
      prisma.booking.count({
        where: {
          status: "CONFIRMED",
          OR: [
            { date: { gt: todayWIB } },
            { date: todayWIB, endHour: { gt: currentHourWIB } },
          ],
        },
      }),
      prisma.user.count({
        where: { role: { in: ["STUDENT", "STAFF"] } },
      }),
      prisma.court.findMany({ orderBy: { name: "asc" } }),
      prisma.booking.findMany({
        include: {
          court: { select: { id: true, slug: true, name: true, sportType: true } },
          user: { select: { id: true, fullName: true, binusId: true, role: true } },
          _count: { select: { participants: true } },
        },
        orderBy: [{ date: "desc" }, { startHour: "desc" }],
        take: 100,
      }),
    ]);

  const initialBookings: AdminBookingRow[] = bookings.map((b) => ({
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
    court: b.court,
    user: b.user,
    participantCount: b._count.participants,
  }));

  return (
    <AdminDashboardClient
      session={session}
      initialKpis={{
        todaySessions,
        upcomingBookings,
        totalUsers,
        activeCourts: courts.filter((c) => c.isActive).length,
        totalCourts: courts.length,
      }}
      initialCourts={courts}
      initialBookings={initialBookings}
    />
  );
}
