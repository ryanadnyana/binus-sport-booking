import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSessionCookieOptions, signSessionToken } from "@/lib/auth";

export const runtime = "nodejs";

const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(100),
  binusId: z
    .string()
    .trim()
    .min(4, "NIM or Staff ID must be at least 4 characters")
    .max(32),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address (e.g. name@binus.ac.id)"),
  role: z.enum(["STUDENT", "STAFF"]),
  phone: z.string().trim().max(30).optional(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error:
            parsed.error.issues[0]?.message || "Invalid registration details.",
        },
        { status: 400 }
      );
    }

    const { fullName, binusId, email, role, phone, password } = parsed.data;
    const normalizedFullName = fullName.trim().replace(/\s+/g, " ").toUpperCase();
    const normalizedEmail = email.toLowerCase();
    const normalizedId = binusId.toUpperCase();

    const [existingById, existingByEmail] = await Promise.all([
      prisma.user.findFirst({
        where: { binusId: { equals: normalizedId, mode: "insensitive" } },
        select: { id: true },
      }),
      prisma.user.findFirst({
        where: { email: { equals: normalizedEmail, mode: "insensitive" } },
        select: { id: true },
      }),
    ]);

    if (existingById) {
      return NextResponse.json(
        {
          ok: false,
          error: "This NIM / Staff ID is already registered. Please sign in.",
        },
        { status: 409 }
      );
    }

    if (existingByEmail) {
      return NextResponse.json(
        {
          ok: false,
          error: "This BINUS email is already registered. Please sign in.",
        },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const created = await prisma.user.create({
      data: {
        binusId: normalizedId,
        fullName: normalizedFullName,
        email: normalizedEmail,
        role,
        phone: phone || null,
        passwordHash,
      },
    });

    const sessionPayload = {
      userId: created.id,
      binusId: created.binusId,
      fullName: created.fullName,
      email: created.email,
      role: created.role,
    };

    const token = await signSessionToken(sessionPayload);
    const response = NextResponse.json(
      { ok: true, user: sessionPayload },
      { status: 201 }
    );
    response.cookies.set({
      ...getSessionCookieOptions(),
      value: token,
    });

    return response;
  } catch (error) {
    console.error("[REGISTER_ERROR]", error);

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        return NextResponse.json(
          {
            ok: false,
            error: "NIM / Staff ID or BINUS Email is already registered.",
          },
          { status: 409 }
        );
      }
      if (error.code === "P1001" || error.code === "P1017") {
        return NextResponse.json(
          {
            ok: false,
            error: "Database connection timeout. Please try again.",
          },
          { status: 503 }
        );
      }
    }

    if (error instanceof Prisma.PrismaClientInitializationError) {
      return NextResponse.json(
        {
          ok: false,
          error: "Database connection timeout. Please try again.",
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        ok: false,
        error: "Unable to create account right now. Please try again.",
      },
      { status: 500 }
    );
  }
}
