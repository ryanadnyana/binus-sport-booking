import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { getJakartaNow } from "@/lib/hall";

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (session.role === "ADMIN") {
      return NextResponse.json(
        { error: "Administrators cannot create or join court bookings." },
        { status: 403 }
      );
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

    const formatted = bookings.map((b) => {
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
    const pastOrCancelled = formatted.filter((b) => !b.isUpcoming);

    return NextResponse.json(
      { upcoming, pastOrCancelled, todayWIB, currentHourWIB },
      { status: 200 }
    );
  } catch (error) {
    console.error("My bookings GET error:", error);
    return NextResponse.json(
      { error: "Unable to load your bookings." },
      { status: 500 }
    );
  }
}
