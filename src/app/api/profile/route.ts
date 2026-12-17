import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  getServerSession,
  getSessionCookieOptions,
  signSessionToken,
} from "@/lib/auth";

const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(100).optional(),
  phone: z.string().trim().max(30).optional().nullable(),
  currentPassword: z.string().optional(),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters")
    .max(100)
    .optional(),
});

export async function PATCH(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input." },
        { status: 400 }
      );
    }

    const { fullName, phone, currentPassword, newPassword } = parsed.data;
    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const updateData: {
      fullName?: string;
      phone?: string | null;
      passwordHash?: string;
    } = {};

    if (fullName !== undefined) {
      updateData.fullName = fullName.trim().replace(/\s+/g, " ").toUpperCase();
    }
    if (phone !== undefined) updateData.phone = phone || null;

    if (newPassword) {
      if (!currentPassword) {
        return NextResponse.json(
          { error: "Please enter your current password to set a new password." },
          { status: 400 }
        );
      }
      const valid = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!valid) {
        return NextResponse.json(
          { error: "Current password is incorrect." },
          { status: 403 }
        );
      }
      updateData.passwordHash = await bcrypt.hash(newPassword, 12);
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: updateData,
      select: {
        id: true,
        binusId: true,
        fullName: true,
        email: true,
        role: true,
        phone: true,
      },
    });

    const newSession = {
      userId: updated.id,
      binusId: updated.binusId,
      fullName: updated.fullName,
      email: updated.email,
      role: updated.role,
    };

    const token = await signSessionToken(newSession);
    const response = NextResponse.json({ user: updated }, { status: 200 });
    response.cookies.set({
      ...getSessionCookieOptions(),
      value: token,
    });

    return response;
  } catch (error) {
    console.error("Profile PATCH error:", error);
    return NextResponse.json(
      { error: "Unable to update profile right now." },
      { status: 500 }
    );
  }
}
