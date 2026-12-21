import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import {
  COURTS_META,
  generateBookingCode,
  generateJoinCode,
  getJakartaNow,
} from "@/lib/hall";

export const runtime = "nodejs";

function normalizePurpose(
  raw: unknown
): "ACADEMIC" | "STUDENT_ACTIVITY" | "EXTRACURRICULAR" {
  const v = String(raw || "").trim().toUpperCase().replace(/\s+/g, "_");
  if (v === "ACADEMIC") return "ACADEMIC";
  if (v === "EXTRACURRICULAR") return "EXTRACURRICULAR";
  return "STUDENT_ACTIVITY";
}

function normalizeVisibility(
  raw: unknown
): "OPEN_ALL" | "LINK_CODE" | "INVITE_ONLY" {
  const v = String(raw || "").trim().toUpperCase();
  if (v === "INVITE_ONLY" || v.includes("INVITE ONLY")) return "INVITE_ONLY";
  if (v === "LINK_CODE" || v.includes("LINK") || v.includes("CODE")) {
    return "LINK_CODE";
  }
  return "OPEN_ALL";
}

const createBookingSchema = z.object({
  courtSlug: z.enum([
    "basketball",
    "futsal",
    "volleyball",
    "badminton-a",
    "badminton-b",
  ]),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format"),
  startHour: z.coerce.number().int().min(6).max(18),
  endHour: z.coerce.number().int().min(7).max(19),
  purpose: z.string().optional(),
  visibility: z.string().optional(),
  notes: z.string().trim().max(240).optional(),
});

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json(
        { error: "Please sign in to reserve a court." },
        { status: 401 }
      );
    }

    if (session.role === "ADMIN") {
      return NextResponse.json(
        { error: "Administrators cannot create or join court bookings." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = createBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid booking details." },
        { status: 400 }
      );
    }

    const { courtSlug, date, startHour, endHour, notes } = parsed.data;
    const purpose = normalizePurpose(parsed.data.purpose);
    const visibility = normalizeVisibility(parsed.data.visibility);

    const duration = endHour - startHour;
    if (duration < 1 || duration > 2) {
      return NextResponse.json(
        { error: "Bookings must be 1 or 2 consecutive hours maximum." },
        { status: 400 }
      );
    }

    const { dateStr: todayWIB, hour: currentHourWIB } = getJakartaNow();
    if (date < todayWIB || (date === todayWIB && startHour <= currentHourWIB)) {
      return NextResponse.json(
        {
          error:
            "Selected time slot has already passed. Please choose an upcoming hour.",
        },
        { status: 400 }
      );
    }

    // Resolve court cleanly (auto-heal if court row was missing)
    const courtMeta = COURTS_META.find((c) => c.slug === courtSlug)!;
    const court = await prisma.court.upsert({
      where: { slug: courtSlug },
      update: {},
      create: {
        slug: courtMeta.slug,
        name: courtMeta.name,
        sportType: courtMeta.sportType,
        zoneMeshName: courtMeta.zoneMeshName,
        isActive: true,
      },
    });

    if (!court.isActive) {
      return NextResponse.json(
        { error: `${court.name} is currently under maintenance.` },
        { status: 400 }
      );
    }

    // Atomic transaction with generous PgBouncer-safe timeout (20s) & minimal round-trips
    const created = await prisma.$transaction(
      async (tx) => {
        const conflict = await tx.booking.findFirst({
          where: {
            date,
            status: "CONFIRMED",
            startHour: { lt: endHour },
            endHour: { gt: startHour },
          },
          include: {
            court: { select: { name: true } },
          },
        });

        if (conflict) {
          throw new Error(
            `HALL_LOCK_CONFLICT:Multipurpose Hall is already reserved for ${conflict.court.name} during that time.`
          );
        }

        const bookingCode = generateBookingCode();
        const joinCode = generateJoinCode();

        return tx.booking.create({
          data: {
            bookingCode,
            userId: session.userId,
            courtId: court.id,
            date,
            startHour,
            endHour,
            purpose,
            visibility,
            joinCode,
            notes: notes || null,
            status: "CONFIRMED",
            participants: {
              create: {
                userId: session.userId,
              },
            },
          },
          include: {
            court: true,
            user: {
              select: { id: true, fullName: true, binusId: true, role: true },
            },
            participants: {
              include: {
                user: { select: { id: true, fullName: true, binusId: true } },
              },
            },
          },
        });
      },
      { maxWait: 10000, timeout: 20000 }
    );

    return NextResponse.json({ ok: true, booking: created }, { status: 201 });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.startsWith("HALL_LOCK_CONFLICT:")
    ) {
      return NextResponse.json(
        { error: error.message.replace("HALL_LOCK_CONFLICT:", "") },
        { status: 409 }
      );
    }

    console.error("[BOOKING_CREATE_ERROR]", error);

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2003") {
        return NextResponse.json(
          { error: "Your session has expired. Please sign out and sign in again." },
          { status: 401 }
        );
      }
      if (error.code === "P2002") {
        return NextResponse.json(
          { error: "A booking code collision occurred. Please click Confirm again." },
          { status: 409 }
        );
      }
      if (error.code === "P2028" || error.code === "P1001" || error.code === "P1017") {
        return NextResponse.json(
          { error: "Database connection timed out. Please try again." },
          { status: 503 }
        );
      }
    }

    return NextResponse.json(
      { error: "Unable to confirm booking right now. Please try again." },
      { status: 500 }
    );
  }
}
