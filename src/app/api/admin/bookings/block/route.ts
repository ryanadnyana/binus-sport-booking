import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { generateBookingCode, generateJoinCode } from "@/lib/hall";

export const runtime = "nodejs";

const blockSchema = z.object({
  courtSlug: z.enum([
    "basketball",
    "futsal",
    "volleyball",
    "badminton-a",
    "badminton-b",
  ]),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format"),
  startHour: z.number().int().min(6).max(18),
  endHour: z.number().int().min(7).max(19),
  purpose: z.enum(["ACADEMIC", "STUDENT_ACTIVITY", "EXTRACURRICULAR"]).default("ACADEMIC"),
  notes: z.string().trim().min(2, "Provide an event or maintenance reason").max(240),
});

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = blockSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid schedule block." },
        { status: 400 }
      );
    }

    const { courtSlug, date, startHour, endHour, purpose, notes } = parsed.data;
    if (endHour <= startHour) {
      return NextResponse.json(
        { error: "End hour must be after start hour." },
        { status: 400 }
      );
    }

    const court = await prisma.court.findUnique({ where: { slug: courtSlug } });
    if (!court) {
      return NextResponse.json({ error: "Court not found." }, { status: 404 });
    }

    const created = await prisma.$transaction(async (tx) => {
      const conflict = await tx.booking.findFirst({
        where: {
          date,
          status: "CONFIRMED",
          startHour: { lt: endHour },
          endHour: { gt: startHour },
        },
        include: { court: { select: { name: true } } },
      });

      if (conflict) {
        throw new Error(
          `HALL_LOCK_CONFLICT:Multipurpose Hall already has a confirmed booking (${conflict.bookingCode} • ${conflict.court.name}) during that window. Cancel it first to override.`
        );
      }

      return tx.booking.create({
        data: {
          bookingCode: generateBookingCode(),
          userId: session.userId,
          courtId: court.id,
          date,
          startHour,
          endHour,
          purpose,
          visibility: "INVITE_ONLY",
          joinCode: generateJoinCode(),
          notes,
          status: "CONFIRMED",
          participants: {
            create: { userId: session.userId },
          },
        },
        include: {
          court: { select: { id: true, slug: true, name: true, sportType: true } },
          user: { select: { id: true, fullName: true, binusId: true, role: true } },
        },
      });
    }, { maxWait: 10000, timeout: 20000 });

    return NextResponse.json({ booking: created }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("HALL_LOCK_CONFLICT:")) {
      return NextResponse.json(
        { error: error.message.replace("HALL_LOCK_CONFLICT:", "") },
        { status: 409 }
      );
    }
    console.error("Admin block POST error:", error);
    return NextResponse.json(
      { error: "Unable to block hall schedule." },
      { status: 500 }
    );
  }
}
