import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionCookieOptions, signSessionToken } from "@/lib/auth";

export const runtime = "nodejs";

const loginSchema = z.object({
  binusId: z.string().trim().min(3, "Enter your NIM or Staff ID"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  mode: z.enum(["user", "admin"]).optional().default("user"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials" },
        { status: 400 }
      );
    }

    const { binusId, password, mode } = parsed.data;

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { binusId: { equals: binusId, mode: "insensitive" } },
          { email: { equals: binusId, mode: "insensitive" } },
        ],
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Invalid NIM / Staff ID or password." },
        { status: 401 }
      );
    }

    const passwordValid = await bcrypt.compare(password, user.passwordHash);
    if (!passwordValid) {
      return NextResponse.json(
        { error: "Invalid NIM / Staff ID or password." },
        { status: 401 }
      );
    }

    if (mode === "admin" && user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "This account does not have Facility Administrator privileges." },
        { status: 403 }
      );
    }

    const sessionPayload = {
      userId: user.id,
      binusId: user.binusId,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
    };

    const token = await signSessionToken(sessionPayload);
    const response = NextResponse.json({ user: sessionPayload }, { status: 200 });
    response.cookies.set({
      ...getSessionCookieOptions(),
      value: token,
    });

    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Unable to sign in right now. Please try again." },
      { status: 500 }
    );
  }
}
