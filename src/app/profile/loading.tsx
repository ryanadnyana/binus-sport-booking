import React from "react";

export default function ProfileLoading() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="h-48 animate-pulse rounded-3xl border border-[#E2E8F0] bg-white" />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="h-72 animate-pulse rounded-3xl border border-[#E2E8F0] bg-white" />
          <div className="h-72 animate-pulse rounded-3xl border border-[#E2E8F0] bg-white" />
        </div>
      </div>
    </div>
  );
}
