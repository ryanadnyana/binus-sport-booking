import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";

const joinSchema = z.object({
  joinCode: z.string().trim().optional(),
});

function extractJoinCode(raw?: string): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  // Support pasting full invite links like https://.../join/JOIN-8492 or /join/JOIN-8492
  const match = trimmed.match(/\/join\/([A-Za-z0-9-]+)/i);
  if (match && match[1]) {
    return match[1].toUpperCase();
  }
  return trimmed.toUpperCase();
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json(
        { error: "Please sign in to join a campus game." },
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
    let body: unknown = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const parsed = joinSchema.safeParse(body);
    const submittedCode = extractJoinCode(
      parsed.success ? parsed.data.joinCode : undefined
    );

    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        court: { select: { name: true, slug: true } },
        participants: {
          include: {
            user: { select: { id: true, fullName: true, binusId: true } },
          },
        },
      },
    });

    if (!booking || booking.status !== "CONFIRMED") {
      return NextResponse.json(
        { error: "This game session is no longer active." },
        { status: 404 }
      );
    }

    const alreadyJoined =
      booking.userId === session.userId ||
      booking.participants.some((p) => p.userId === session.userId);

    if (alreadyJoined) {
      return NextResponse.json(
        {
          joined: true,
          alreadyJoined: true,
          joinCode: booking.joinCode,
        },
        { status: 200 }
      );
    }

    if (booking.visibility !== "OPEN_ALL") {
      if (!submittedCode) {
        return NextResponse.json(
          { error: "Please enter the host's Join Code or invite link." },
          { status: 400 }
        );
      }

      if (submittedCode !== booking.joinCode.toUpperCase()) {
        return NextResponse.json(
          {
            error:
              "Invalid or expired join code. Please check with the host and try again.",
          },
          { status: 403 }
        );
      }
    }

    await prisma.gameParticipant.create({
      data: {
        bookingId: booking.id,
        userId: session.userId,
      },
    });

    return NextResponse.json(
      {
        joined: true,
        joinCode: booking.joinCode,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Join game error:", error);
    return NextResponse.json(
      { error: "Unable to join this game right now. Please try again." },
      { status: 500 }
    );
  }
}
