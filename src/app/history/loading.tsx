import React from "react";

export default function HistoryLoading() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="h-12 w-44 animate-pulse rounded-full border border-[#E2E8F0] bg-white" />
          <div className="hidden h-12 w-80 animate-pulse rounded-full border border-[#E2E8F0] bg-white md:block" />
        </div>
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-8 w-44 animate-pulse rounded-xl bg-[#E2E8F0]" />
            <div className="h-4 w-72 animate-pulse rounded-lg bg-[#E2E8F0]/70" />
          </div>
          <div className="h-11 w-36 animate-pulse rounded-full bg-[#0091D7]/30" />
        </div>
        <div className="flex gap-2">
          <div className="h-10 w-44 animate-pulse rounded-full bg-[#0091D7]/25" />
          <div className="h-10 w-40 animate-pulse rounded-full bg-white" />
        </div>
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-36 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
