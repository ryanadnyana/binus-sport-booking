import React from "react";

export default function HomeLoading() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="h-12 w-44 animate-pulse rounded-full border border-[#E2E8F0] bg-white" />
          <div className="hidden h-12 w-80 animate-pulse rounded-full border border-[#E2E8F0] bg-white md:block" />
        </div>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2.5">
            <div className="h-6 w-52 animate-pulse rounded-full bg-[#E2E8F0]" />
            <div className="h-8 w-72 animate-pulse rounded-xl bg-[#E2E8F0]" />
            <div className="h-4 w-96 max-w-full animate-pulse rounded-lg bg-[#E2E8F0]/70" />
          </div>
          <div className="h-11 w-40 animate-pulse rounded-full bg-[#0091D7]/30" />
        </div>
        <div className="flex gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-9 w-24 animate-pulse rounded-full bg-white" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-56 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
