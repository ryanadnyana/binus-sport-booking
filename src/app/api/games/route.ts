import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { getJakartaNow } from "@/lib/hall";

export async function GET() {
  try {
    const session = await getServerSession();
    const { dateStr: todayWIB, hour: currentHourWIB } = getJakartaNow();

    const bookings = await prisma.booking.findMany({
      where: {
        status: "CONFIRMED",
        OR: [
          { date: { gt: todayWIB } },
          {
            date: todayWIB,
            endHour: { gt: currentHourWIB },
          },
        ],
      },
      include: {
        court: {
          select: { id: true, slug: true, name: true, sportType: true },
        },
        user: {
          select: { id: true, fullName: true, binusId: true, role: true },
        },
        participants: {
          orderBy: { joinedAt: "asc" },
          include: {
            user: {
              select: { id: true, fullName: true, binusId: true },
            },
          },
        },
      },
      orderBy: [{ date: "asc" }, { startHour: "asc" }],
    });

    const games = bookings.map((b) => {
      const isHost = session ? b.userId === session.userId : false;
      const hasJoined = session
        ? isHost || b.participants.some((p) => p.userId === session.userId)
        : false;
      const isLiveNow =
        b.date === todayWIB &&
        b.startHour <= currentHourWIB &&
        b.endHour > currentHourWIB;

      // Never expose joinCode for restricted sessions unless requester is host or already a participant
      const canSeeJoinCode =
        b.visibility === "OPEN_ALL" || isHost || hasJoined;

      return {
        id: b.id,
        bookingCode: b.bookingCode,
        date: b.date,
        startHour: b.startHour,
        endHour: b.endHour,
        purpose: b.purpose,
        visibility: b.visibility,
        notes: b.notes,
        joinCode: canSeeJoinCode ? b.joinCode : null,
        isLiveNow,
        isHost,
        hasJoined,
        court: b.court,
        host: b.user,
        participants: b.participants.map((p) => ({
          id: p.user.id,
          fullName: p.user.fullName,
          binusId: p.user.binusId,
        })),
      };
    });

    return NextResponse.json(
      {
        todayWIB,
        currentHourWIB,
        games,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Games GET error:", error);
    return NextResponse.json(
      { error: "Unable to load campus game sessions." },
      { status: 500 }
    );
  }
}
