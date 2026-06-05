"use client";

import React, { useState, useEffect } from "react";
import type { MarketingChannel, MarketingChannelConfig, Promotion, PromotionStatus } from "./types";
import { CHANNELS, SAMPLE_PROMOTIONS } from "./data";

const ITEMS_PER_PAGE = 5;

const STATUS_CONFIG: Record<PromotionStatus, { label: string; className: string; dot: string }> = {
  sent:      { label: "Sent",      className: "bg-success-50 text-success-700 dark:bg-success-500/10 dark:text-success-400", dot: "#12b76a" },
  scheduled: { label: "Scheduled", className: "bg-warning-50 text-warning-700 dark:bg-warning-500/10 dark:text-warning-400", dot: "#f79009" },
  draft:     { label: "Draft",     className: "bg-gray-100 text-gray-600 dark:bg-white/5 dark:text-gray-400",                dot: "#667085" },
  failed:    { label: "Failed",    className: "bg-error-50 text-error-700 dark:bg-error-500/10 dark:text-error-400",         dot: "#f04438" },
  running:   { label: "Running",   className: "bg-green-50 text-green-700 dark:bg-green-500/10 dark:text-green-400",         dot: "#15803d" },
  stopped:   { label: "Stopped",   className: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",                dot: "#dc2626" },
};

function StatusPill({ status }: { status: PromotionStatus }) {
  const s = STATUS_CONFIG[status];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${s.className}`}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: s.dot }} />
      {s.label}
    </span>
  );
}

export function ChannelsManager() {
  const [active,      setActive]      = useState<MarketingChannel | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const count = (id: MarketingChannel) => SAMPLE_PROMOTIONS.filter((p: Promotion) => p.channels.includes(id)).length;
  const sel   = active ? CHANNELS.find((c: MarketingChannelConfig) => c.id === active) : null;
  const promos = active ? SAMPLE_PROMOTIONS.filter((p: Promotion) => p.channels.includes(active)) : [];

  const totalPages    = Math.ceil(promos.length / ITEMS_PER_PAGE);
  const activePage    = currentPage > totalPages ? 1 : currentPage;
  const paginatedPromos = promos.slice((activePage - 1) * ITEMS_PER_PAGE, activePage * ITEMS_PER_PAGE);

  // Reset to page 1 when channel changes
  useEffect(() => { setCurrentPage(1); }, [active]);

  return (
    <div className="flex flex-col gap-5">

      {/* Channel stat cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {CHANNELS.map((ch: MarketingChannelConfig) => {
          const n  = count(ch.id);
          const on = active === ch.id;
          return (
            <button
              key={ch.id}
              onClick={() => setActive(on ? null : ch.id)}
              className="flex flex-col gap-3 p-5 rounded-2xl border text-left transition-all w-full bg-white dark:bg-gray-800 hover:shadow-theme-sm"
              style={{
                borderColor:     on ? ch.color : undefined,
                borderWidth:     on ? 1.5       : 1,
                backgroundColor: on ? `${ch.color}08` : undefined,
              }}
            >
              <span style={{ color: ch.color }}>
                <i className={ch.icon} style={{ fontSize: 22 }} aria-hidden="true" />
              </span>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                {ch.label}
              </p>
              <p className="text-2xl font-semibold text-gray-800 dark:text-white/90">{n}</p>
              <span className="inline-flex items-center gap-1.5 text-xs text-success-600 dark:text-success-400">
                <span className="w-1.5 h-1.5 rounded-full bg-success-500" />
                Active
              </span>
            </button>
          );
        })}
      </div>

      {/* Campaign detail panel */}
      {sel && (
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-800 overflow-hidden">
          <div className="flex items-center gap-2.5 px-5 py-4 border-b border-gray-100 dark:border-gray-700">
            <span style={{ color: sel.color }}>
              <i className={sel.icon} style={{ fontSize: 16 }} aria-hidden="true" />
            </span>
            <span className="text-sm font-medium text-gray-800 dark:text-white/90">
              {sel.label} campaigns
            </span>
            <span className="ml-auto text-xs text-gray-400 dark:text-gray-500">
              {promos.length} total
            </span>
          </div>

          {promos.length === 0 ? (
            <p className="px-5 py-8 text-sm text-center text-gray-400 dark:text-gray-500">
              No campaigns for this channel yet.
            </p>
          ) : (
            paginatedPromos.map((p: Promotion, i: number) => (
              <div
                key={p.id}
                className={`flex items-center justify-between px-5 py-3.5 ${i > 0 ? "border-t border-gray-100 dark:border-gray-700" : ""}`}
              >
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate">
                  {p.title}
                </span>
                <StatusPill status={p.status} />
              </div>
            ))
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 px-5 py-3 border-t border-gray-100 dark:border-gray-700">
              <button
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                disabled={activePage === 1}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m15 18-6-6 6-6"/>
                </svg>
              </button>
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400 select-none">
                Page <strong className="text-gray-800 dark:text-white">{activePage}</strong> of {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                disabled={activePage === totalPages}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m9 18 6-6-6-6"/>
                </svg>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}