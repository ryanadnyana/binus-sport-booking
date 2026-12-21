import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getSessionCookieOptions, signSessionToken } from "@/lib/auth";

export const runtime = "nodejs";

const GENERIC_AUTH_ERROR = "Invalid ID or password.";
const IDENTIFIER_ALLOWLIST = /^[A-Za-z0-9._@-]+$/;

function unauthorizedResponse() {
  return NextResponse.json({ error: GENERIC_AUTH_ERROR }, { status: 401 });
}

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return unauthorizedResponse();
    }

    if (!body || typeof body !== "object") {
      return unauthorizedResponse();
    }

    const record = body as Record<string, unknown>;
    const rawIdentifier =
      typeof record.binusId === "string"
        ? record.binusId
        : typeof record.identifier === "string"
          ? record.identifier
          : "";
    const rawPassword = typeof record.password === "string" ? record.password : "";

    const trimmedId = rawIdentifier.trim();

    // Strict length bounds and alphanumeric allowlist gate (blocks SQL metacharacters & comments before DB query)
    if (
      !trimmedId ||
      trimmedId.length > 50 ||
      !rawPassword ||
      rawPassword.length > 128 ||
      !IDENTIFIER_ALLOWLIST.test(trimmedId) ||
      trimmedId.includes("--")
    ) {
      return unauthorizedResponse();
    }

    // Strictly parameterized Prisma ORM query (zero raw SQL)
    const user = trimmedId.includes("@")
      ? await prisma.user.findUnique({
          where: { email: trimmedId.toLowerCase() },
        })
      : await prisma.user.findFirst({
          where: { binusId: { equals: trimmedId, mode: "insensitive" } },
        });

    if (!user) {
      return unauthorizedResponse();
    }

    const passwordValid = await bcrypt.compare(rawPassword, user.passwordHash);
    if (!passwordValid) {
      return unauthorizedResponse();
    }

    const sessionPayload = {
      userId: user.id,
      binusId: user.binusId,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
    };

    const token = await signSessionToken(sessionPayload);
    const response = NextResponse.json(
      {
        user: {
          id: user.id,
          identifier: user.binusId,
          name: user.fullName,
          ...sessionPayload,
        },
      },
      { status: 200 }
    );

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
