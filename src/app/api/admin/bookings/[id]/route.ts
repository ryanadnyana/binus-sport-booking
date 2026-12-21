import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";

const patchSchema = z.object({
  status: z.enum(["COMPLETED", "CANCELLED"]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid status update." },
        { status: 400 }
      );
    }

    const updated = await prisma.booking.update({
      where: { id },
      data: { status: parsed.data.status },
      select: { id: true, bookingCode: true, status: true },
    });

    return NextResponse.json({ booking: updated }, { status: 200 });
  } catch (error) {
    console.error("Admin booking PATCH error:", error);
    return NextResponse.json(
      { error: "Unable to update booking status." },
      { status: 500 }
    );
  }
}
