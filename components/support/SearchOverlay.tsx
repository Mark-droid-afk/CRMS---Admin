"use client";

import { useRef, useEffect, useMemo } from "react";
import type { SupportTicket, TicketStatus } from "@/components/types";
import type { ChannelFilter } from "./types";
import { STATUS_CFG } from "./constants";
import { formatDate } from "./helpers";
import Avatar from "./Avatar";

interface SearchOverlayProps {
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  statusFilter: TicketStatus | "all";
  setStatusFilter: (v: TicketStatus | "all") => void;
  channelFilter: ChannelFilter;
  setChannelFilter: (v: ChannelFilter) => void;
  onClose: () => void;
  recentSearches: string[];
  allTickets: SupportTicket[];
  onSelectTicket: (id: string) => void;
}

export default function SearchOverlay({
  searchQuery,
  setSearchQuery,
  statusFilter,
  setStatusFilter,
  channelFilter,
  setChannelFilter,
  onClose,
  recentSearches,
  allTickets,
  onSelectTicket,
}: SearchOverlayProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const hasFilters = statusFilter !== "all" || channelFilter !== "all" || searchQuery !== "";

  function clearAll() {
    setSearchQuery("");
    setStatusFilter("all");
    setChannelFilter("all");
  }

  const results = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return allTickets.filter((t) =>
      t.customerName.toLowerCase().includes(q) ||
      t.subject.toLowerCase().includes(q) ||
      t.id.toLowerCase().includes(q) ||
      t.messages.some((m) => m.text.toLowerCase().includes(q))
    );
  }, [searchQuery, allTickets]);

  return (
    <div className="absolute inset-0 z-50 bg-white dark:bg-gray-900 flex flex-col" style={{ borderRadius: "inherit" }}>

      {/* Search input row */}
      <div className="flex items-center gap-2 px-3 sm:px-4 py-3 border-b border-gray-100 dark:border-gray-800">
        <button
          onClick={onClose}
          className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 flex-shrink-0 transition-colors"
        >
          <i className="ti ti-chevron-left" style={{ fontSize: 17 }} />
        </button>
        <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 focus-within:border-brand-400 focus-within:ring-2 focus-within:ring-brand-500/20 transition-all min-w-0">
          <i className="ti ti-search text-gray-400 flex-shrink-0" style={{ fontSize: 15 }} />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search tickets…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 text-sm bg-transparent border-none outline-none text-gray-800 dark:text-white placeholder-gray-400 min-w-0"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="text-gray-400 hover:text-gray-600 flex-shrink-0 transition-colors"
            >
              <i className="ti ti-x" style={{ fontSize: 13 }} />
            </button>
          )}
          {hasFilters && (
            <button
              onClick={clearAll}
              className="text-xs font-semibold text-brand-500 hover:text-brand-600 whitespace-nowrap flex-shrink-0 pl-1 border-l border-gray-200 dark:border-gray-600 ml-1 transition-colors"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Filter row */}
      <div className="flex items-center gap-2 px-3 sm:px-4 py-2.5 border-b border-gray-100 dark:border-gray-800 overflow-x-auto">
        {[
          {
            value: statusFilter,
            onChange: (v: string) => setStatusFilter(v as TicketStatus | "all"),
            options: [
              ["all",      "Status"],
              ["unread",   "Unread"],
              ["read",     "Read"],
              ["open",     "Open"],
              ["resolved", "Resolved"],
            ] as const,
            active: statusFilter !== "all",
          },
          {
            value: channelFilter,
            onChange: (v: string) => setChannelFilter(v as ChannelFilter),
            options: [
              ["all",    "Channel"],
              ["email",  "Email"],
              ["in-app", "In-app"],
            ] as const,
            active: channelFilter !== "all",
          },
        ].map((sel, i) => (
          <div key={i} className="relative flex-shrink-0">
            <select
              value={sel.value}
              onChange={(e) => sel.onChange(e.target.value)}
              className={`text-xs font-semibold pl-3 pr-6 py-1.5 rounded-lg border cursor-pointer outline-none appearance-none transition-colors ${
                sel.active
                  ? "border-brand-400 bg-brand-50 dark:bg-brand-900/20 text-brand-600"
                  : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300"
              }`}
            >
              {sel.options.map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
            <i
              className="ti ti-chevron-down absolute right-1.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
              style={{ fontSize: 10 }}
            />
          </div>
        ))}
      </div>

      {/* Results / recents */}
      <div className="flex-1 overflow-y-auto">
        {searchQuery.trim() ? (
          results.length > 0 ? (
            <>
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider px-4 sm:px-5 pt-3 pb-1">
                {results.length} result{results.length !== 1 ? "s" : ""}
              </p>
              {results.map((t) => {
                const cfg  = STATUS_CFG[t.status];
                const last = t.messages[t.messages.length - 1];
                return (
                  <button
                    key={t.id}
                    onClick={() => { onSelectTicket(t.id); onClose(); }}
                    className="w-full text-left px-4 sm:px-5 py-3.5 hover:bg-gray-50 dark:hover:bg-gray-800 border-b border-gray-100 dark:border-gray-800 flex gap-3 items-start transition-colors"
                  >
                    <Avatar initials={t.initials} index={t.avatarIndex} size={38} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-gray-800 dark:text-white truncate">{t.customerName}</span>
                        <span
                          className="text-[10px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap flex-shrink-0"
                          style={{ background: cfg.bg, color: cfg.color }}
                        >
                          {cfg.label}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">{t.subject}</p>
                      <p className="text-[11px] text-gray-400 dark:text-gray-500 truncate mt-0.5">
                        {last.text.slice(0, 55)}{last.text.length > 55 ? "…" : ""}
                      </p>
                    </div>
                  </button>
                );
              })}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-40 gap-2 text-center px-6">
              <i className="ti ti-search-off text-gray-300 dark:text-gray-600" style={{ fontSize: 30 }} />
              <p className="text-sm text-gray-400 dark:text-gray-500">
                No results for <span className="font-semibold">&ldquo;{searchQuery}&rdquo;</span>
              </p>
            </div>
          )
        ) : recentSearches.length > 0 ? (
          <div className="px-3 sm:px-4 py-3">
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider px-1 mb-2">Search history</p>
            {recentSearches.map((s, i) => (
              <button
                key={i}
                onClick={() => setSearchQuery(s)}
                className="w-full flex items-center gap-2.5 px-2 py-2.5 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg transition-colors text-left"
              >
                <i className="ti ti-search text-gray-400 flex-shrink-0" style={{ fontSize: 13 }} />
                {s}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}