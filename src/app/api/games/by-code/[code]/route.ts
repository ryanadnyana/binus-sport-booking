import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const normalized = decodeURIComponent(code).trim().toUpperCase();
    const candidates = normalized.startsWith("JOIN-")
      ? [normalized]
      : [normalized, `JOIN-${normalized}`];

    const booking = await prisma.booking.findFirst({
      where: {
        OR: candidates.map((candidate) => ({
          joinCode: { equals: candidate, mode: "insensitive" },
        })),
        status: "CONFIRMED",
      },
      include: {
        court: { select: { id: true, slug: true, name: true, sportType: true } },
        user: { select: { id: true, fullName: true, binusId: true, role: true } },
        participants: {
          include: {
            user: { select: { id: true, fullName: true, binusId: true } },
          },
        },
      },
    });

    if (!booking) {
      return NextResponse.json(
        { error: "Invalid or expired invite code." },
        { status: 404 }
      );
    }

    const session = await getServerSession();
    const isHost = session ? booking.userId === session.userId : false;
    const hasJoined = session
      ? isHost ||
        booking.participants.some((p) => p.userId === session.userId)
      : false;

    return NextResponse.json(
      {
        game: {
          id: booking.id,
          bookingCode: booking.bookingCode,
          date: booking.date,
          startHour: booking.startHour,
          endHour: booking.endHour,
          purpose: booking.purpose,
          visibility: booking.visibility,
          joinCode: booking.joinCode,
          notes: booking.notes,
          isLiveNow: false,
          isHost,
          hasJoined,
          court: booking.court,
          host: booking.user,
          participants: booking.participants.map((p) => ({
            id: p.user.id,
            fullName: p.user.fullName,
            binusId: p.user.binusId,
          })),
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Game by-code GET error:", error);
    return NextResponse.json(
      { error: "Unable to resolve invite code." },
      { status: 500 }
    );
  }
}
