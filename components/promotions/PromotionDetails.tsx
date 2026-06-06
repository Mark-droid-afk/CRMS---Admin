"use client";

import React from "react";
import { createPortal } from "react-dom";
import type { StorePromotion as Promotion } from "@/components/types";
import { PROMOTION_TYPE_CONFIG } from "@/components/data";
import { StatusBadge } from "@/components/shared/StatusBadge";

// ─── Props ────────────────────────────────────────────────────────────────────
interface PromotionDetailProps {
  promotion: Promotion;
  onClose: () => void;
  onEdit: (p: Promotion) => void;
  onCancel: (p: Promotion) => void;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatDate(str?: string) {
  if (!str) return "—";
  const d = new Date(str);
  if (isNaN(d.getTime())) return str; // already YYYY-MM-DD display format
  return d.toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" });
}

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[11px] font-semibold uppercase tracking-widest text-gray-400">{label}</span>
      <div className="text-sm text-gray-800 dark:text-gray-100">{children}</div>
    </div>
  );
}

function Divider() {
  return <div className="h-px bg-gray-100 dark:bg-gray-800" />;
}

// ─── Component ────────────────────────────────────────────────────────────────
export function PromotionDetail({ promotion: p, onClose, onEdit, onCancel }: PromotionDetailProps) {
  const cfg = PROMOTION_TYPE_CONFIG[p.promotionType as keyof typeof PROMOTION_TYPE_CONFIG] ?? PROMOTION_TYPE_CONFIG.Discount;

  const isEditable  = p.status === "active" || p.status === "draft";
  const isCancellable = p.status === "active" || p.status === "draft";

  return createPortal(
    <div
      className="fixed inset-0 z-[500] flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ animation: "overlayIn 0.2s ease both" }}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      {/* Panel */}
      <div
        className="relative z-10 w-full sm:w-[480px] max-h-[92vh] bg-white dark:bg-gray-900 rounded-t-3xl sm:rounded-2xl border border-gray-200 dark:border-gray-700 shadow-2xl flex flex-col"
        style={{ animation: "panelIn 0.25s cubic-bezier(0.34,1.56,0.64,1) both" }}
      >
        {/* ── Header ── */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: `${cfg.color}18` }}
            >
              <i className={`ti ${cfg.icon}`} style={{ fontSize: 17, color: cfg.color }} />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white leading-tight line-clamp-1">
                {p.title}
              </h2>
              <p className="text-xs text-gray-400 mt-0.5">{cfg.label}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex-shrink-0"
          >
            <i className="ti ti-x" style={{ fontSize: 15 }} />
          </button>
        </div>

        {/* ── Body ── */}
        <div className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-5">

          {/* Status + dates row */}
          <div className="flex items-center gap-3 flex-wrap">
            <StatusBadge status={p.status} />
            {(p.startDate || p.endDate) && (
              <span className="inline-flex items-center gap-1.5 text-xs text-gray-400">
                <i className="ti ti-calendar" style={{ fontSize: 12 }} />
                {p.startDate ?? "—"} → {p.endDate ?? "—"}
              </span>
            )}
          </div>

          {/* Description */}
          {p.description && (
            <>
              <Divider />
              <DetailRow label="Description">
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{p.description}</p>
              </DetailRow>
            </>
          )}

          <Divider />

          {/* Core details grid */}
          <div className="grid grid-cols-2 gap-4">
            <DetailRow label="Type">
              <span className="inline-flex items-center gap-1.5">
                <i className={`ti ${cfg.icon}`} style={{ fontSize: 13, color: cfg.color }} />
                {cfg.label}
              </span>
            </DetailRow>

            {p.discountValue != null && (
              <DetailRow label="Value">
                <span className="font-semibold" style={{ color: cfg.color }}>{p.discountValue}% off</span>
              </DetailRow>
            )}

            {p.voucherCode && (
              <DetailRow label="Voucher Code">
                <code className="font-mono text-sm bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded text-gray-700 dark:text-gray-300 tracking-wider">
                  {p.voucherCode}
                </code>
              </DetailRow>
            )}

            <DetailRow label="Start Date">{formatDate(p.startDate)}</DetailRow>
            <DetailRow label="End Date">{formatDate(p.endDate)}</DetailRow>
          </div>

          <Divider />

          {/* Meta */}
          <div className="grid grid-cols-2 gap-4">
            <DetailRow label="Created By">{p.createdBy}</DetailRow>
            <DetailRow label="Created At">{formatDate(p.createdAt)}</DetailRow>
            {p.cancelledAt && (
              <DetailRow label="Cancelled At">{formatDate(p.cancelledAt)}</DetailRow>
            )}
            {p.accomplishedAt && (
              <DetailRow label="Accomplished At">{formatDate(p.accomplishedAt)}</DetailRow>
            )}
          </div>

          {/* Cancelled / Accomplished banners */}
          {p.status === "cancelled" && (
            <>
              <Divider />
              <div className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20">
                <i className="ti ti-ban mt-0.5" style={{ fontSize: 14, color: "#ef4444" }} />
                <p className="text-xs text-red-600 dark:text-red-400 leading-relaxed">
                  This promotion has been cancelled and is no longer active.
                  {p.cancelledAt && ` Cancelled on ${formatDate(p.cancelledAt)}.`}
                </p>
              </div>
            </>
          )}

          {p.status === "accomplished" && (
            <>
              <Divider />
              <div className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-green-50 dark:bg-green-500/10 border border-green-100 dark:border-green-500/20">
                <i className="ti ti-circle-check mt-0.5" style={{ fontSize: 14, color: "#16a34a" }} />
                <p className="text-xs text-green-700 dark:text-green-400 leading-relaxed">
                  This promotion has been completed successfully.
                  {p.accomplishedAt && ` Marked done on ${formatDate(p.accomplishedAt)}.`}
                </p>
              </div>
            </>
          )}
        </div>

        {/* ── Footer Actions ── */}
        {(isEditable || isCancellable) && (
          <div className="flex items-center gap-3 px-6 py-4 border-t border-gray-100 dark:border-gray-800 flex-shrink-0">
            {isCancellable && (
              <button
                onClick={() => onCancel(p)}
                className="flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-xl border border-red-200 dark:border-red-500/30 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
              >
                <i className="ti ti-ban" style={{ fontSize: 13 }} />
                Cancel
              </button>
            )}
            {isEditable && (
              <button
                onClick={() => { onEdit(p); onClose(); }}
                className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold rounded-xl bg-blue-500 hover:bg-blue-600 text-white transition-colors"
              >
                <i className="ti ti-pencil" style={{ fontSize: 13 }} />
                Edit Promotion
              </button>
            )}
          </div>
        )}
      </div>

      <style>{`
        @keyframes overlayIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes panelIn   { from { opacity: 0; transform: translateY(20px) scale(0.97) } to { opacity: 1; transform: none } }
      `}</style>
    </div>,
    document.body
  );
}