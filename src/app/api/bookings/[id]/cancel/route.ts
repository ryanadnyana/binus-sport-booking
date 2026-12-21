import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { getJakartaNow } from "@/lib/hall";

export const runtime = "nodejs";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (session.role === "ADMIN") {
      return NextResponse.json(
        { error: "Administrators must manage bookings from the Admin Dashboard." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const { dateStr: todayWIB, hour: currentHourWIB } = getJakartaNow();

    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        participants: { select: { userId: true } },
      },
    });

    if (!booking) {
      return NextResponse.json(
        { error: "Booking not found." },
        { status: 404 }
      );
    }

    const isHost = booking.userId === session.userId;
    const isParticipant = booking.participants.some(
      (p) => p.userId === session.userId
    );

    if (!isHost && !isParticipant) {
      return NextResponse.json(
        { error: "You are not part of this session." },
        { status: 403 }
      );
    }

    if (booking.status !== "CONFIRMED") {
      return NextResponse.json(
        { error: "Only active confirmed bookings can be modified." },
        { status: 400 }
      );
    }

    const hasStarted =
      booking.date < todayWIB ||
      (booking.date === todayWIB && booking.startHour <= currentHourWIB);

    if (isHost) {
      if (hasStarted) {
        return NextResponse.json(
          { error: "Reservations cannot be cancelled after their start time." },
          { status: 400 }
        );
      }

      await prisma.booking.update({
        where: { id: booking.id },
        data: { status: "CANCELLED" },
      });

      return NextResponse.json(
        { action: "CANCELLED", bookingId: booking.id },
        { status: 200 }
      );
    }

    // Joined participant leaves cleanly
    await prisma.gameParticipant.delete({
      where: {
        bookingId_userId: {
          bookingId: booking.id,
          userId: session.userId,
        },
      },
    });

    return NextResponse.json(
      { action: "LEFT", bookingId: booking.id },
      { status: 200 }
    );
  } catch (error) {
    console.error("Cancel/Leave booking error:", error);
    return NextResponse.json(
      { error: "Unable to process request right now." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return POST(request, context);
}
