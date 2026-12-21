import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { getJakartaNow } from "@/lib/hall";

export async function GET(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date") || "";
    const courtSlug = searchParams.get("courtSlug") || "";
    const status = searchParams.get("status") || "";
    const q = (searchParams.get("q") || "").trim();

    const { dateStr: todayWIB, hour: currentHourWIB } = getJakartaNow();

    const where: Record<string, unknown> = {};
    if (date) where.date = date;
    if (courtSlug && courtSlug !== "all") {
      where.court = { slug: courtSlug };
    }
    if (status && status !== "ALL") {
      where.status = status;
    }
    if (q) {
      where.OR = [
        { bookingCode: { contains: q, mode: "insensitive" } },
        { joinCode: { contains: q, mode: "insensitive" } },
        { notes: { contains: q, mode: "insensitive" } },
        { user: { fullName: { contains: q, mode: "insensitive" } } },
        { user: { binusId: { contains: q, mode: "insensitive" } } },
      ];
    }

    const [
      todaySessions,
      upcomingBookings,
      totalUsers,
      courts,
      bookings,
    ] = await Promise.all([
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
        where,
        include: {
          court: { select: { id: true, slug: true, name: true, sportType: true } },
          user: { select: { id: true, fullName: true, binusId: true, role: true } },
          _count: { select: { participants: true } },
        },
        orderBy: [{ date: "desc" }, { startHour: "desc" }],
        take: 100,
      }),
    ]);

    const activeCourts = courts.filter((c) => c.isActive).length;

    return NextResponse.json(
      {
        kpis: {
          todaySessions,
          upcomingBookings,
          totalUsers,
          activeCourts,
          totalCourts: courts.length,
        },
        courts,
        bookings: bookings.map((b) => ({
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
        })),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Admin dashboard GET error:", error);
    return NextResponse.json(
      { error: "Unable to load administrator dashboard." },
      { status: 500 }
    );
  }
}
