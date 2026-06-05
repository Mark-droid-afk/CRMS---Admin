"use client";

import { useState } from "react";
import type { FeedbackEntry, FeedbackRating } from "./types";

function StarDisplay({ value }: { value: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <svg key={s} width="13" height="13" viewBox="0 0 24 24"
          fill={s <= value ? "#F59E0B" : "none"}
          stroke={s <= value ? "#F59E0B" : "#D0D5DD"}
          strokeWidth="1.5">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      ))}
    </div>
  );
}

function Avatar({ anonymous, name }: { anonymous: boolean; name: string }) {
  if (anonymous) {
    return (
      <div className="w-10 h-10 rounded-full flex-shrink-0 bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
          stroke="#9CA3AF" strokeWidth="1.8">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
        </svg>
      </div>
    );
  }
  const initials = name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const COLORS = [
    { bg: "#E1F5EE", fg: "#085041" },
    { bg: "#EEEDFE", fg: "#3C3489" },
    { bg: "#FAECE7", fg: "#712B13" },
    { bg: "#E6F1FB", fg: "#0C447C" },
    { bg: "#FBEAF0", fg: "#72243E" },
  ];
  const c = COLORS[name.charCodeAt(0) % COLORS.length];
  return (
    <div
      className="w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold"
      style={{ backgroundColor: c.bg, color: c.fg }}
    >
      {initials}
    </div>
  );
}

function RatingBadge({ rating }: { rating: number }) {
  const config = {
    5: { label: "Excellent", cls: "bg-success-50 text-success-700 dark:bg-success-500/10 dark:text-success-400"           },
    4: { label: "Very Good", cls: "bg-blue-light-50 text-blue-light-700 dark:bg-blue-light-500/10 dark:text-blue-light-400" },
    3: { label: "Good",      cls: "bg-warning-50 text-warning-700 dark:bg-warning-500/10 dark:text-warning-400"            },
    2: { label: "Fair",      cls: "bg-orange-50 text-orange-700 dark:bg-orange-500/10 dark:text-orange-400"                },
    1: { label: "Poor",      cls: "bg-error-50 text-error-700 dark:bg-error-500/10 dark:text-error-400"                    },
  };
  const c = config[rating as keyof typeof config];
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${c.cls}`}>
      {c.label}
    </span>
  );
}

function RatingBar({ star, count, total }: { star: number; count: number; total: number }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-gray-500 dark:text-gray-400 w-2 text-right">{star}</span>
      <svg width="11" height="11" viewBox="0 0 24 24" fill="#F59E0B" stroke="#F59E0B" strokeWidth="1.5">
        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
      </svg>
      <div className="flex-1 h-1.5 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden">
        <div
          className="h-full rounded-full bg-amber-400 transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs text-gray-400 dark:text-gray-500 w-4 text-right">{count}</span>
    </div>
  );
}

const RATING_FILTERS: { value: FeedbackRating | "all"; label: string }[] = [
  { value: "all", label: "All Ratings" },
  { value: 5,     label: "5 Stars"     },
  { value: 4,     label: "4 Stars"     },
  { value: 3,     label: "3 Stars"     },
  { value: 2,     label: "2 Stars"     },
  { value: 1,     label: "1 Star"      },
];

interface FeedbackListProps {
  feedback: FeedbackEntry[];
}

const ITEMS_PER_PAGE = 5;

export function FeedbackList({ feedback }: FeedbackListProps) {
  const [query,        setQuery]        = useState("");
  const [ratingFilter, setRatingFilter] = useState<FeedbackRating | "all">("all");
  const [anonFilter,   setAnonFilter]   = useState<"all" | "named" | "anonymous">("all");
  const [expanded,     setExpanded]     = useState<string | null>(null);
  const [currentPage,  setCurrentPage]  = useState<number>(1);

  const total = feedback.length;
  const avg   = total
    ? (feedback.reduce((s, f) => s + f.rating, 0) / total).toFixed(1)
    : "—";

  const filtered = feedback.filter((f) => {
    const matchQ = f.customerName.toLowerCase().includes(query.toLowerCase()) ||
                   f.comment.toLowerCase().includes(query.toLowerCase()) ||
                   f.product.toLowerCase().includes(query.toLowerCase());
    const matchR = ratingFilter === "all" || f.rating === ratingFilter;
    const matchA = anonFilter === "all" ||
                   (anonFilter === "anonymous" && f.anonymous) ||
                   (anonFilter === "named"     && !f.anonymous);
    return matchQ && matchR && matchA;
  });

  const totalPages    = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const activePage    = currentPage > totalPages ? 1 : currentPage;
  const startIndex    = (activePage - 1) * ITEMS_PER_PAGE;
  const paginatedData = filtered.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  return (
    <div className="flex flex-col gap-5 w-full">

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 w-full">
        {[
          { label: "Total Reviews",  value: total,                                         cls: "text-gray-800 dark:text-white/90"      },
          { label: "Avg Rating",     value: avg,                                           cls: "text-warning-600 dark:text-warning-400" },
          { label: "5-Star Reviews", value: feedback.filter((f) => f.rating === 5).length, cls: "text-success-600 dark:text-success-400" },
        ].map((stat) => (
          <div key={stat.label}
            className="p-5 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm">
            <p className="mb-2 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              {stat.label}
            </p>
            <p className={`text-3xl font-bold ${stat.cls}`}>{stat.value}</p>
          </div>
        ))}

        <div className="p-5 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm flex flex-col justify-center gap-2">
          <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-1">
            Rating breakdown
          </p>
          {[5, 4, 3, 2, 1].map((s) => (
            <RatingBar
              key={s}
              star={s}
              count={feedback.filter((f) => f.rating === s).length}
              total={total}
            />
          ))}
        </div>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-hide w-full">
        <div className="relative flex-shrink-0 w-72">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            width="15" height="15" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
          </svg>
          <input
            type="text"
            placeholder="Search by customer, product, or keyword..."
            value={query}
            onChange={(e) => { setQuery(e.target.value); setCurrentPage(1); }}
            className="w-full pl-9 pr-4 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition"
          />
        </div>

        <select
          value={String(ratingFilter)}
          onChange={(e) => {
            setRatingFilter(e.target.value === "all" ? "all" : Number(e.target.value) as FeedbackRating);
            setCurrentPage(1);
          }}
          className="flex-shrink-0 px-3 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 cursor-pointer transition"
        >
          {RATING_FILTERS.map((f) => (
            <option key={String(f.value)} value={String(f.value)}>{f.label}</option>
          ))}
        </select>

        <select
          value={anonFilter}
          onChange={(e) => { setAnonFilter(e.target.value as "all" | "named" | "anonymous"); setCurrentPage(1); }}
          className="flex-shrink-0 px-3 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 cursor-pointer transition"
        >
          <option value="all">All Authors</option>
          <option value="named">Named Only</option>
          <option value="anonymous">Anonymous Only</option>
        </select>
      </div>

      <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden shadow-sm w-full">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-800">
          <div>
            <h2 className="text-sm font-semibold text-gray-800 dark:text-white/90">
              Customer Feedback
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              {filtered.length} of {total} review{total !== 1 ? "s" : ""}
            </p>
          </div>
        </div>

        {paginatedData.length === 0 ? (
          <div className="py-16 text-center text-sm text-gray-400 dark:text-gray-500">
            No feedback found matching your filters.
          </div>
        ) : (
          paginatedData.map((f, i) => (
            <div
              key={f.id}
              className={i > 0 ? "border-t border-gray-100 dark:border-gray-800" : ""}
            >
              <div className="flex items-start gap-4 px-5 py-4">
                <Avatar anonymous={f.anonymous ?? false} name={f.customerName} />

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-4 mb-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-gray-800 dark:text-white/90">
                        {f.anonymous ? "Anonymous Customer" : f.customerName}
                      </span>
                      {f.anonymous && (
                        <span className="text-xs font-medium text-gray-400 dark:text-gray-500 bg-gray-100 dark:bg-white/5 px-2 py-0.5 rounded-full uppercase tracking-wide">
                          Anonymous
                        </span>
                      )}
                      <RatingBadge rating={f.rating} />
                    </div>
                    <span className="text-xs text-gray-400 dark:text-gray-500 flex-shrink-0">{f.date}</span>
                  </div>

                  <div className="flex items-center gap-3 mb-2">
                    <StarDisplay value={f.rating} />
                    <span className="text-xs text-gray-400 dark:text-gray-500">·</span>
                    <span className="text-xs font-medium text-brand-500 dark:text-brand-400 bg-brand-50 dark:bg-brand-500/10 px-2 py-0.5 rounded-full">
                      {f.product}
                    </span>
                  </div>

                  <p className={`text-sm text-gray-500 dark:text-gray-400 leading-relaxed ${expanded === f.id ? "" : "line-clamp-2"}`}>
                    {f.comment}
                  </p>
                  {f.comment.length > 120 && (
                    <button
                      onClick={() => setExpanded(expanded === f.id ? null : f.id)}
                      className="mt-1 text-xs text-brand-500 dark:text-brand-400 hover:underline"
                    >
                      {expanded === f.id ? "Show less" : "Read more"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 px-5 py-3 border-t border-gray-100 dark:border-gray-800">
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
    </div>
  );
}