import React from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth";
import { RegisterForm } from "@/components/RegisterForm";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const session = await getServerSession();
  if (session) {
    redirect(session.role === "ADMIN" ? "/admin" : "/home");
  }

  return <RegisterForm />;
}
