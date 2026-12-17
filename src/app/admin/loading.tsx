import React from "react";

export default function AdminLoading() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-6 w-48 animate-pulse rounded-full bg-[#F8B133]/30" />
            <div className="h-8 w-80 animate-pulse rounded-xl bg-[#E2E8F0]" />
          </div>
          <div className="h-11 w-44 animate-pulse rounded-full bg-[#0091D7]/30" />
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white"
            />
          ))}
        </div>
        <div className="h-44 animate-pulse rounded-3xl border border-[#E2E8F0] bg-white" />
        <div className="h-80 animate-pulse rounded-3xl border border-[#E2E8F0] bg-white" />
      </div>
    </div>
  );
}
