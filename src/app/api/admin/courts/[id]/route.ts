import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";

const courtToggleSchema = z.object({
  isActive: z.boolean(),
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
    const parsed = courtToggleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
    }

    const updated = await prisma.court.update({
      where: { id },
      data: { isActive: parsed.data.isActive },
    });

    return NextResponse.json({ court: updated }, { status: 200 });
  } catch (error) {
    console.error("Admin court PATCH error:", error);
    return NextResponse.json(
      { error: "Unable to update court status." },
      { status: 500 }
    );
  }
}
