import React from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth";
import { BookingFlowClient } from "@/components/BookingFlowClient";

export const dynamic = "force-dynamic";

export default async function BookingPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login?redirect=/booking");
  }
  if (session.role === "ADMIN") {
    redirect("/admin");
  }

  return <BookingFlowClient session={session} />;
}
