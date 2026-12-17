import React from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { ProfileClient } from "@/components/ProfileClient";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login?redirect=/profile");
  }

  const [userRecord, hostedCount, joinedCount] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.userId },
      select: { phone: true },
    }),
    prisma.booking.count({
      where: { userId: session.userId },
    }),
    prisma.gameParticipant.count({
      where: { userId: session.userId },
    }),
  ]);

  return (
    <ProfileClient
      session={session}
      initialPhone={userRecord?.phone || ""}
      hostedCount={hostedCount}
      joinedCount={joinedCount}
    />
  );
}
