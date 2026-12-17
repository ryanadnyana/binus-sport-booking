import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getJakartaNow, OPERATING_HOURS } from "@/lib/hall";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const { dateStr: todayWIB, hour: currentHourWIB } = getJakartaNow();
    const date = searchParams.get("date") || todayWIB;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json(
        { error: "Invalid date format. Expected YYYY-MM-DD." },
        { status: 400 }
      );
    }

    const bookings = await prisma.booking.findMany({
      where: {
        date,
        status: "CONFIRMED",
      },
      include: {
        court: { select: { slug: true, name: true } },
        user: { select: { fullName: true } },
      },
      orderBy: { startHour: "asc" },
    });

    const isPastDate = date < todayWIB;
    const isToday = date === todayWIB;

    const slots = OPERATING_HOURS.map((hour) => {
      const passed = isPastDate || (isToday && hour <= currentHourWIB);

      // Shared Multipurpose Hall Lock Rule: any confirmed booking at hour H locks ALL 5 courts
      const occupying = bookings.find(
        (b) => b.startHour <= hour && b.endHour > hour
      );

      if (occupying) {
        return {
          hour,
          status: "LOCKED" as const,
          occupiedByCourt: occupying.court.name,
          occupiedByCourtSlug: occupying.court.slug,
          occupiedByUser: occupying.user.fullName,
          bookingCode: occupying.bookingCode,
        };
      }

      if (passed) {
        return {
          hour,
          status: "PASSED" as const,
          occupiedByCourt: null,
          occupiedByCourtSlug: null,
          occupiedByUser: null,
          bookingCode: null,
        };
      }

      return {
        hour,
        status: "AVAILABLE" as const,
        occupiedByCourt: null,
        occupiedByCourtSlug: null,
        occupiedByUser: null,
        bookingCode: null,
      };
    });

    return NextResponse.json(
      {
        date,
        timezone: "Asia/Jakarta",
        todayWIB,
        currentHourWIB,
        slots,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Availability GET error:", error);
    return NextResponse.json(
      { error: "Unable to load hall availability." },
      { status: 500 }
    );
  }
}
