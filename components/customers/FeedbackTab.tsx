"use client";

import type { Feedback } from "@/components/types";

// ── Helpers ───────────────────────────────────────────────────────────────────

function getFeedbackRating(f: Feedback):  number { return (f as any).rating  ?? (f as any).score  ?? (f as any).stars  ?? 0; }
function getFeedbackComment(f: Feedback): string  { return (f as any).comment ?? (f as any).review ?? (f as any).message ?? (f as any).text ?? ""; }
function getFeedbackDate(f: Feedback):    string  { return (f as any).date    ?? (f as any).createdAt ?? ""; }
function getFeedbackProduct(f: Feedback): string  { return (f as any).product ?? (f as any).item ?? ""; }
function getFeedbackId(f: Feedback, i: number): string { return (f as any).id ?? String(i); }

// ── Star Rating ───────────────────────────────────────────────────────────────

export function StarRating({ rating, max = 5 }: { rating: number; max?: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: max }).map((_, i) => (
        <i key={i} className={`ti ${i < Math.round(rating) ? "ti-star-filled text-amber-400" : "ti-star text-gray-300 dark:text-gray-600"}`} style={{ fontSize: 13 }} />
      ))}
    </div>
  );
}

// ── Feedback Tab ──────────────────────────────────────────────────────────────

export function FeedbackTab({ feedback }: { feedback: Feedback[] }) {
  const avg = feedback.length ? feedback.reduce((s, f) => s + getFeedbackRating(f), 0) / feedback.length : 0;

  if (feedback.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl py-12 flex flex-col items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
          <i className="ti ti-star text-gray-500 dark:text-gray-400" style={{ fontSize: 22 }} />
        </div>
        <p className="text-sm text-gray-500 dark:text-gray-400">No feedback yet.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {feedback.length >= 2 && (
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-5 flex items-center gap-6">
          <div className="flex flex-col items-center">
            <span className="text-4xl font-bold text-gray-900 dark:text-white">{avg.toFixed(1)}</span>
            <StarRating rating={avg} />
            <span className="text-xs text-gray-500 dark:text-gray-400 mt-1">{feedback.length} review{feedback.length !== 1 ? "s" : ""}</span>
          </div>
          <div className="flex-1 flex flex-col gap-1.5">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = feedback.filter((f) => Math.round(getFeedbackRating(f)) === star).length;
              const pct   = feedback.length ? Math.round((count / feedback.length) * 100) : 0;
              return (
                <div key={star} className="flex items-center gap-2">
                  <span className="text-xs text-gray-500 dark:text-gray-400 w-3 text-right">{star}</span>
                  <i className="ti ti-star-filled text-amber-400" style={{ fontSize: 10 }} />
                  <div className="flex-1 h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                    <div className="h-full bg-amber-400 rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-xs text-gray-400 w-5 text-right">{count}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-100">All reviews</h3>
          <span className="text-xs font-semibold text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-2.5 py-1 rounded-full">{feedback.length}</span>
        </div>
        <ul className="divide-y divide-gray-100 dark:divide-gray-800">
          {feedback.map((f, i) => {
            const rating  = getFeedbackRating(f);
            const comment = getFeedbackComment(f);
            const date    = getFeedbackDate(f);
            const product = getFeedbackProduct(f);
            return (
              <li key={getFeedbackId(f, i)} className="px-4 py-4">
                <div className="flex items-start justify-between gap-3 mb-1.5">
                  <div className="flex items-center gap-2">
                    <StarRating rating={rating} />
                    <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">{rating.toFixed(1)}</span>
                  </div>
                  {date && <span className="text-xs text-gray-400 dark:text-gray-500 whitespace-nowrap">{date}</span>}
                </div>
                {product && <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1"><i className="ti ti-package mr-1" style={{ fontSize: 11 }} />{product}</p>}
                {comment && <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{comment}</p>}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}