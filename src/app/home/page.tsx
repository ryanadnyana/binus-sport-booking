import React from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { getJakartaNow } from "@/lib/hall";
import { HomeLobbyClient } from "@/components/HomeLobbyClient";
import type { LobbyGameItem } from "@/components/JoinRestrictedGameModal";

export const dynamic = "force-dynamic";

export default async function HomeHubPage() {
  const session = await getServerSession();
  if (session?.role === "ADMIN") {
    redirect("/admin");
  }

  const { dateStr: todayWIB, hour: currentHourWIB } = getJakartaNow();

  const bookingsResult = await prisma.booking
    .findMany({
      where: {
        status: "CONFIRMED",
        OR: [
          { date: { gt: todayWIB } },
          {
            date: todayWIB,
            endHour: { gt: currentHourWIB },
          },
        ],
      },
      include: {
        court: {
          select: { id: true, slug: true, name: true, sportType: true },
        },
        user: {
          select: { id: true, fullName: true, binusId: true, role: true },
        },
        participants: {
          orderBy: { joinedAt: "asc" },
          include: {
            user: {
              select: { id: true, fullName: true, binusId: true },
            },
          },
        },
      },
      orderBy: [{ date: "asc" }, { startHour: "asc" }],
    })
    .catch((err) => {
      console.error("HomeHubPage transient DB error:", err);
      return null;
    });

  const initialGames: LobbyGameItem[] = (bookingsResult ?? []).map((b) => {
    const isHost = session ? b.userId === session.userId : false;
    const hasJoined = session
      ? isHost || b.participants.some((p) => p.userId === session.userId)
      : false;
    const isLiveNow =
      b.date === todayWIB &&
      b.startHour <= currentHourWIB &&
      b.endHour > currentHourWIB;
    const canSeeJoinCode = b.visibility === "OPEN_ALL" || isHost || hasJoined;

    return {
      id: b.id,
      bookingCode: b.bookingCode,
      date: b.date,
      startHour: b.startHour,
      endHour: b.endHour,
      purpose: b.purpose,
      visibility: b.visibility,
      notes: b.notes,
      joinCode: canSeeJoinCode ? b.joinCode : null,
      isLiveNow,
      isHost,
      hasJoined,
      court: b.court,
      host: b.user,
      participants: b.participants.map((p) => ({
        id: p.user.id,
        fullName: p.user.fullName,
        binusId: p.user.binusId,
      })),
    };
  });

  return <HomeLobbyClient session={session} initialGames={initialGames} />;
}
