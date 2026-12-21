import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json(
        { error: "Please sign in to leave a game session." },
        { status: 401 }
      );
    }

    if (session.role === "ADMIN") {
      return NextResponse.json(
        { error: "Administrators cannot create or join court bookings." },
        { status: 403 }
      );
    }

    const { id } = await context.params;

    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        participants: {
          where: { userId: session.userId },
          select: { id: true, userId: true },
        },
      },
    });

    if (!booking || booking.status !== "CONFIRMED") {
      return NextResponse.json(
        { error: "Game session not found or no longer active." },
        { status: 404 }
      );
    }

    if (booking.userId === session.userId) {
      return NextResponse.json(
        {
          error:
            "Hosts cannot leave their own booking. Please cancel the booking instead.",
        },
        { status: 400 }
      );
    }

    const isParticipant = booking.participants.some(
      (p) => p.userId === session.userId
    );

    if (!isParticipant) {
      return NextResponse.json(
        { error: "You are not a joined participant in this game session." },
        { status: 404 }
      );
    }

    await prisma.gameParticipant.delete({
      where: {
        bookingId_userId: {
          bookingId: booking.id,
          userId: session.userId,
        },
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Successfully left the game session",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Leave game error:", error);
    return NextResponse.json(
      { error: "Unable to leave this game session right now. Please try again." },
      { status: 500 }
    );
  }
}
