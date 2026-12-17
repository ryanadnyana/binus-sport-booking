import React from "react";

export default function BookingLoading() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="h-12 w-44 animate-pulse rounded-full border border-[#E2E8F0] bg-white" />
          <div className="hidden h-12 w-72 animate-pulse rounded-full border border-[#E2E8F0] bg-white lg:block" />
          <div className="hidden h-12 w-80 animate-pulse rounded-full border border-[#E2E8F0] bg-white md:block" />
        </div>
        <div className="space-y-2">
          <div className="h-8 w-56 animate-pulse rounded-xl bg-[#E2E8F0]" />
          <div className="h-4 w-80 animate-pulse rounded-lg bg-[#E2E8F0]/70" />
        </div>
        <div className="h-[520px] w-full animate-pulse rounded-3xl border border-[#E2E8F0] bg-white" />
      </div>
    </div>
  );
}
