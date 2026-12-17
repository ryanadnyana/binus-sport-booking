import React from "react";
import { getServerSession } from "@/lib/auth";
import { CampusPortalExperience } from "@/components/CampusPortalExperience";

export default async function LandingPortalPage() {
  const session = await getServerSession();
  return <CampusPortalExperience session={session} />;
}
