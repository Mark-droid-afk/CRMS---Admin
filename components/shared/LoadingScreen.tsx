"use client";

import React from "react";

function Skeleton({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <div
      className={`rounded-md ${className}`}
      style={{
        background: "linear-gradient(90deg, #f3f3f3 25%, #e8e8e8 50%, #f3f3f3 75%)",
        backgroundSize: "600px 100%",
        animation: "shimmer 1.5s infinite",
        ...style,
      }}
    />
  );
}

const shimmerStyle = `
  @keyframes shimmer {
    0%   { background-position: -600px 0; }
    100% { background-position:  600px 0; }
  }
`;

// ── Promotions skeleton ───────────────────────────────────────────────────────

export function PromotionsSkeleton() {
  return (
    <div className="flex flex-col gap-5">
      {/* Page header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-60" />
          <Skeleton className="h-3.5 w-72" />
        </div>
        <Skeleton className="h-9 w-36 rounded-xl flex-shrink-0" />
      </div>

      {/* Tab bar */}
      <div className="border-b border-gray-200 dark:border-gray-800">
        <div className="flex gap-0 -mb-px">
          {[80, 56, 64].map((w, i) => (
            <div key={i} className="flex items-center gap-2 px-4 py-3">
              <Skeleton className="h-3.5" style={{ width: w }} />
              <Skeleton className="h-4 w-6 rounded-full" />
            </div>
          ))}
        </div>
      </div>

      {/* Search bar */}
      <div className="flex items-center gap-2">
        <Skeleton className="h-7 flex-1 max-w-xs rounded-lg" />
        <Skeleton className="h-3 w-20" />
      </div>

      {/* Rows */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-3 px-4 py-3.5 border-b border-gray-100 dark:border-gray-800 last:border-0"
            style={{ opacity: 1 - i * 0.12 }}
          >
            <Skeleton className="h-5 w-16 rounded-full flex-shrink-0" />
            <div className="flex-1 min-w-0 flex flex-col gap-1.5">
              <Skeleton className="h-3" style={{ width: `${45 + (i % 4) * 10}%` }} />
              <Skeleton className="h-2.5 w-28" />
            </div>
            <div className="hidden sm:flex items-center gap-1.5 flex-shrink-0">
              <Skeleton className="h-5 w-14 rounded-full" />
              <Skeleton className="h-5 w-14 rounded-full" />
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <Skeleton className="h-7 w-7 rounded-lg" />
            </div>
          </div>
        ))}
      </div>

      <style>{shimmerStyle}</style>
    </div>
  );
}

// ── Customer table skeleton ───────────────────────────────────────────────────

export function CustomerTableSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      {/* Toolbar */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-8 w-28" />
          <Skeleton className="h-8 flex-1 min-w-[160px]" />
        </div>
      </div>

      <Skeleton className="h-3 w-24 ml-1" />

      {/* Table */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl shadow-sm overflow-hidden">
        {/* Header */}
        <div
          className="px-4 py-2.5 bg-gray-50/80 dark:bg-gray-800/40 border-b border-gray-100 dark:border-gray-800 grid gap-3 items-center"
          style={{ gridTemplateColumns: "28px 1.5fr 2fr 1fr 1fr 80px 28px" }}
        >
          <Skeleton className="w-3.5 h-3.5 rounded-sm" />
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-2.5" style={{ width: `${55 + (i % 3) * 15}%` }} />
          ))}
          <div />
        </div>

        {/* Rows */}
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="px-4 py-3 border-b border-gray-100 dark:border-gray-800 last:border-0 grid gap-3 items-center"
            style={{ gridTemplateColumns: "28px 1.5fr 2fr 1fr 1fr 80px 28px", opacity: 1 - i * 0.1 }}
          >
            <Skeleton className="w-3.5 h-3.5 rounded-sm" />
            <Skeleton className="h-2.5" style={{ width: `${50 + (i % 4) * 10}%` }} />
            <Skeleton className="h-2.5" style={{ width: `${60 + (i % 3) * 8}%` }} />
            <Skeleton className="h-2.5" style={{ width: `${40 + (i % 2) * 15}%` }} />
            <Skeleton className="h-2.5 hidden md:block" style={{ width: "70%" }} />
            <Skeleton className="h-5 w-16 rounded-full" />
            <div />
          </div>
        ))}

        {/* Paginator */}
        <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-gray-100 dark:border-gray-800">
          <Skeleton className="h-6 w-12" />
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-6 w-8" />
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-7 w-7" />
          <Skeleton className="h-7 w-7" />
        </div>
      </div>

      <style>{shimmerStyle}</style>
    </div>
  );
}

// ── Customer detail skeleton ──────────────────────────────────────────────────

export function CustomerDetailSkeleton() {
  return (
    <div className="-m-4 sm:-m-6">
      {/* Header */}
      <div className="w-full bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
        <div className="flex items-center gap-2 px-4 sm:px-6 h-14">
          <Skeleton className="w-8 h-8 rounded-lg" />
          <Skeleton className="w-7 h-7 rounded-full" />
          <Skeleton className="h-3.5 w-36" />
          <Skeleton className="h-5 w-14 rounded-full hidden xs:block" />
          <div className="ml-auto flex gap-1">
            <Skeleton className="w-8 h-8 rounded-lg" />
            <Skeleton className="w-8 h-8 rounded-lg" />
            <Skeleton className="w-8 h-8 rounded-lg" />
          </div>
        </div>
        <div className="flex gap-0 px-4 sm:px-6">
          {["Overview", "Marketing", "Orders", "Feedback"].map((_, i) => (
            <Skeleton key={i} className="h-2.5 w-16 mx-4 my-3" />
          ))}
        </div>
      </div>

      {/* Body */}
      <div className="px-4 sm:px-6 pt-5 pb-6 flex flex-col lg:flex-row gap-4">
        <div className="w-full lg:w-64 lg:flex-shrink-0">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-4 flex flex-col gap-3">
            <Skeleton className="h-2.5 w-24 mb-1" />
            <div className="grid grid-cols-2 lg:grid-cols-1 gap-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i}>
                  <Skeleton className="h-2 w-16 mb-1.5" />
                  <Skeleton className="h-3" style={{ width: `${50 + (i % 3) * 15}%` }} />
                </div>
              ))}
              <div>
                <Skeleton className="h-2 w-20 mb-1.5" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
            </div>
            <div className="mt-2">
              <Skeleton className="h-2 w-24 mb-2" />
              <Skeleton className="h-9 w-full rounded-xl" />
            </div>
          </div>
        </div>
        <div className="flex-1 min-w-0 flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-3.5">
                <Skeleton className="h-2.5 w-20 mb-3" />
                <Skeleton className="h-6 w-12" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <style>{shimmerStyle}</style>
    </div>
  );
}

// ── Support skeleton ──────────────────────────────────────────────────────────

export function SupportSkeleton() {
  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-52" />
          <Skeleton className="h-3.5 w-64" />
        </div>
        <Skeleton className="h-9 w-28 rounded-xl" />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-xl sm:rounded-2xl px-4 sm:px-5 py-3 sm:py-4 flex items-center gap-3 sm:gap-4 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
            <Skeleton className="w-9 sm:w-11 h-9 sm:h-11 rounded-lg sm:rounded-xl flex-shrink-0" />
            <div className="flex flex-col gap-1.5 flex-1 min-w-0">
              <Skeleton className="h-6 w-10" />
              <Skeleton className="h-2.5 w-16" />
            </div>
          </div>
        ))}
      </div>

      <div className="flex border border-gray-200 dark:border-gray-700 rounded-xl sm:rounded-2xl overflow-hidden bg-white dark:bg-gray-900" style={{ height: "calc(100dvh - 280px)", minHeight: 460 }}>
        <div className="w-full md:w-[300px] lg:w-[360px] flex-shrink-0 flex flex-col border-r border-gray-200 dark:border-gray-700">
          <div className="px-4 sm:px-5 py-3 sm:py-3.5 border-b border-gray-100 dark:border-gray-800 flex items-center gap-3">
            <Skeleton className="w-8 h-8 rounded-full flex-shrink-0" />
            <Skeleton className="h-3.5 w-12" />
            <Skeleton className="h-7 w-20 rounded-lg" />
            <div className="flex-1" />
            <Skeleton className="w-8 h-8 rounded-xl" />
          </div>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="px-4 sm:px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex gap-3 items-start" style={{ opacity: 1 - i * 0.12 }}>
              <Skeleton className="w-11 h-11 rounded-full flex-shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <Skeleton className="h-3 w-28" />
                  <Skeleton className="h-2.5 w-10 flex-shrink-0" />
                </div>
                <Skeleton className="h-2.5 w-40" />
                <div className="flex items-center justify-between gap-2">
                  <Skeleton className="h-2 w-32" />
                  <Skeleton className="h-4 w-14 rounded-full flex-shrink-0" />
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="flex-1 hidden md:flex flex-col items-center justify-center gap-4 bg-gray-50/40 dark:bg-gray-900/40 px-8">
          <Skeleton className="w-24 h-20 rounded-2xl" />
          <div className="flex flex-col gap-2 items-center">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-52" />
          </div>
        </div>
      </div>

      <style>{shimmerStyle}</style>
    </div>
  );
}

// ── Tickets skeleton ──────────────────────────────────────────────────────────

export function TicketsSkeleton() {
  return (
    <div className="flex flex-col h-full">
      {/* Page header */}
      <div className="px-6 pt-6 pb-1 flex-shrink-0">
        <Skeleton className="h-6 w-40 mb-2" />
        <Skeleton className="h-3.5 w-64" />
      </div>

      {/* Tabs */}
      <div className="px-6 border-b border-gray-200 dark:border-gray-700 mt-3 flex-shrink-0">
        <div className="flex gap-0 -mb-px">
          {[72, 60, 76].map((w, i) => (
            <div key={i} className="flex items-center gap-2 px-4 py-3">
              <Skeleton className="h-3.5" style={{ width: w }} />
              <Skeleton className="h-5 w-5 rounded-full" />
            </div>
          ))}
        </div>
      </div>

      {/* Cards */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 flex flex-col gap-3"
            style={{ opacity: 1 - i * 0.15 }}
          >
            {/* Header row */}
            <div className="flex items-center gap-2">
              <Skeleton className="h-3.5 w-16" />
              <Skeleton className="h-5 w-16 rounded-full" />
              <Skeleton className="h-5 w-14 rounded-full" />
            </div>
            {/* Title */}
            <Skeleton className="h-3.5" style={{ width: `${50 + (i % 3) * 12}%` }} />
            {/* Description */}
            <Skeleton className="h-2.5 w-full" />
            <Skeleton className="h-2.5 w-4/5" />
            {/* Meta */}
            <div className="flex items-center gap-3">
              <Skeleton className="h-2.5 w-24" />
              <Skeleton className="h-2.5 w-2.5 rounded-full" />
              <Skeleton className="h-2.5 w-20" />
              <Skeleton className="h-2.5 w-2.5 rounded-full" />
              <Skeleton className="h-2.5 w-20" />
            </div>
            {/* Action buttons */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100 dark:border-gray-700">
              <Skeleton className="h-7 w-16 rounded" />
              <Skeleton className="h-7 w-20 rounded" />
            </div>
          </div>
        ))}
      </div>

      <style>{shimmerStyle}</style>
    </div>
  );
}

// ── Campaigns skeleton ────────────────────────────────────────────────────────

export function CampaignsSkeleton() {
  return (
    <div className="h-full flex flex-col">
      {/* Page header */}
      <div className="border-b border-gray-200 dark:border-gray-800 px-6 py-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-6 w-36" />
            <Skeleton className="h-3.5 w-52" />
          </div>
          <Skeleton className="h-9 w-36 rounded-xl flex-shrink-0" />
        </div>
        {/* Tabs */}
        <div className="flex gap-1">
          {[80, 56, 64].map((w, i) => (
            <div key={i} className="flex items-center gap-2 px-4 py-2">
              <Skeleton className="h-3.5" style={{ width: w }} />
              <Skeleton className="h-4 w-6 rounded-full" />
            </div>
          ))}
        </div>
      </div>

      {/* Cards grid */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-4 flex flex-col gap-3"
              style={{ opacity: 1 - i * 0.12 }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <Skeleton className="w-9 h-9 rounded-xl flex-shrink-0" />
                  <div className="flex flex-col gap-1.5 flex-1 min-w-0">
                    <Skeleton className="h-3.5" style={{ width: `${50 + (i % 3) * 15}%` }} />
                    <Skeleton className="h-2.5 w-24" />
                  </div>
                </div>
                <Skeleton className="h-5 w-16 rounded-full flex-shrink-0" />
              </div>
              <Skeleton className="h-2.5 w-full" />
              <Skeleton className="h-2.5 w-3/4" />
              <div className="flex items-center gap-1.5 flex-wrap">
                <Skeleton className="h-5 w-14 rounded-full" />
                <Skeleton className="h-5 w-14 rounded-full" />
                <Skeleton className="h-5 w-20 rounded-full" />
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-800">
                <Skeleton className="h-2.5 w-28" />
                <Skeleton className="h-7 w-7 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <style>{shimmerStyle}</style>
    </div>
  );
}

// ── Full-page spinner (fallback) ──────────────────────────────────────────────

export function LoadingSpinner({ message = "Loading..." }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div
        className="w-8 h-8 rounded-full border-2 border-gray-200 dark:border-gray-700"
        style={{ borderTopColor: "#5c6ef8", animation: "spin 0.7s linear infinite" }}
      />
      <p className="text-sm text-gray-400 dark:text-gray-500">{message}</p>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

// ── Default export ────────────────────────────────────────────────────────────

type PageName = "customers" | "promotions" | "support" | "tickets" | "campaigns";

export default function LoadingScreen({ page }: { page: PageName }) {
  return (
    <div className="p-4 sm:p-6 mx-auto w-full">
      {page === "customers"  && <CustomerTableSkeleton />}
      {page === "promotions" && <PromotionsSkeleton />}
      {page === "support"    && <SupportSkeleton />}
      {page === "tickets"    && <TicketsSkeleton />}
      {page === "campaigns"  && <CampaignsSkeleton />}
    </div>
  );
}