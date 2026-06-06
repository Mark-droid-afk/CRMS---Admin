"use client";

import { useState, useRef, useEffect } from "react";
import type { Order } from "@/components/types";

// ── Constants ─────────────────────────────────────────────────────────────────

const ORDER_STATUS_STYLE: Record<string, { bg: string; color: string }> = {
  delivered:  { bg: "#EAF3DE", color: "#27500A" },
  processing: { bg: "#E6F1FB", color: "#0C447C" },
  refunded:   { bg: "#FAEEDA", color: "#633806" },
  cancelled:  { bg: "#FCEBEB", color: "#791F1F" },
};

const TYPE_ICON_MAP: Record<string, string> = {
  complaint: "ti-alert-circle", inquiry: "ti-help-circle", request: "ti-clipboard",
  email: "ti-mail", marketing: "ti-speakerphone", note: "ti-notes",
};

const TYPE_COLOR_MAP: Record<string, { bg: string; color: string }> = {
  complaint: { bg: "#FCEBEB", color: "#791F1F" }, inquiry:   { bg: "#EEEDFE", color: "#3C3489" },
  request:   { bg: "#E6F1FB", color: "#0C447C" }, marketing: { bg: "#E1F5EE", color: "#085041" },
  email:     { bg: "#E1F5EE", color: "#085041" }, note:      { bg: "#FAEEDA", color: "#633806" },
};

const DEFAULT_TYPE_STYLE = { bg: "#F1EFE8", color: "#444441" };

// ── Helpers ───────────────────────────────────────────────────────────────────

export function getActivityIcon(type: string): string {
  const key = Object.keys(TYPE_ICON_MAP).find((k) => type.toLowerCase().includes(k));
  return key ? TYPE_ICON_MAP[key] : "ti-activity";
}

export function getActivityStyle(type: string): { bg: string; color: string } {
  const key = Object.keys(TYPE_COLOR_MAP).find((k) => type.toLowerCase().includes(k));
  return key ? TYPE_COLOR_MAP[key] : DEFAULT_TYPE_STYLE;
}

// ── Row Actions ───────────────────────────────────────────────────────────────

export function RowActions({ onView, onEdit, onRemove, alwaysVisible }: {
  onView: () => void; onEdit: () => void; onRemove: () => void; alwaysVisible?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  return (
    <div className="relative flex-shrink-0" ref={ref}>
      <button onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
        className={`w-6 h-6 flex items-center justify-center rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${alwaysVisible ? "opacity-100 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200" : "opacity-0 group-hover:opacity-100 text-gray-400 hover:text-gray-600"}`}
        title="Actions">
        <i className="ti ti-dots-vertical" style={{ fontSize: 13 }} />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 w-36 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl z-50 py-1 overflow-hidden" style={{ animation: "scaleIn 0.15s ease both" }}>
          <button onClick={(e) => { e.stopPropagation(); setOpen(false); onView(); }} className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-left">
            <i className="ti ti-eye text-gray-400" style={{ fontSize: 13 }} />View
          </button>
          <button onClick={(e) => { e.stopPropagation(); setOpen(false); onEdit(); }} className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-left">
            <i className="ti ti-pencil text-gray-400" style={{ fontSize: 13 }} />Edit
          </button>
          <div className="my-1 border-t border-gray-100 dark:border-gray-800" />
          <button onClick={(e) => { e.stopPropagation(); setOpen(false); onRemove(); }} className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors text-left">
            <i className="ti ti-trash" style={{ fontSize: 13 }} />Remove
          </button>
        </div>
      )}
      <style>{`@keyframes scaleIn { from { opacity:0; transform:scale(0.95); } to { opacity:1; transform:scale(1); } }`}</style>
    </div>
  );
}

// ── History Item ──────────────────────────────────────────────────────────────

export function HistoryItem({ item, onClick, onEdit, onRemove }: {
  item: { type: string; date: string; text: string };
  onClick?: () => void; onEdit?: () => void; onRemove?: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const isEmail = item.type.toLowerCase().includes("email") || item.type.toLowerCase().includes("transactional");
  const icon    = getActivityIcon(item.type);

  return (
    <div className="flex gap-3 py-3 border-b border-gray-100 dark:border-gray-800 last:border-0 group">
      <div className="mt-1 flex-shrink-0 w-7 h-7 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
        <i className={`ti ${icon} text-gray-500 dark:text-gray-400`} style={{ fontSize: 13 }} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={onClick} className="text-sm font-semibold text-gray-800 dark:text-gray-100 hover:text-brand-600 dark:hover:text-brand-400 transition-colors text-left">{item.type}</button>
          <span className="text-xs text-gray-400 dark:text-gray-500">{item.date}</span>
          {onClick && <i className="ti ti-external-link text-gray-300 dark:text-gray-600" style={{ fontSize: 11 }} />}
        </div>
        <div className="text-sm text-gray-600 dark:text-gray-400 mt-0.5 truncate">{item.text}</div>
        {isEmail && (
          <div className="mt-3 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-gray-800/60 flex-wrap gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-sm font-semibold text-gray-800 dark:text-white truncate">{item.text}</span>
                <span className="flex-shrink-0 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400">Opened</span>
                <span className="flex-shrink-0 text-xs text-gray-600 dark:text-gray-400">Opens: 1</span>
              </div>
              <button onClick={() => setExpanded((v) => !v)} className="flex-shrink-0 flex items-center gap-1 text-xs text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors font-medium">
                {expanded ? "Hide" : "Show"} details
                <i className={`ti ti-chevron-${expanded ? "up" : "down"}`} style={{ fontSize: 12 }} />
              </button>
            </div>
            {expanded && (
              <div className="px-4 py-4 flex gap-4 border-t border-gray-100 dark:border-gray-800">
                <div className="w-28 h-20 rounded-lg overflow-hidden flex-shrink-0 border border-gray-200 dark:border-gray-700">
                  <div className="h-8 bg-gray-800 dark:bg-gray-600 w-full" />
                  <div className="p-2 bg-white dark:bg-gray-900 flex flex-col gap-1">
                    <div className="h-1.5 bg-gray-200 dark:bg-gray-600 rounded w-3/4" />
                    <div className="h-1.5 bg-gray-100 dark:bg-gray-700 rounded w-1/2" />
                  </div>
                </div>
                <div className="flex flex-col gap-3">
                  <div>
                    <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Subject</div>
                    <div className="text-sm text-gray-800 dark:text-gray-200">{item.text}</div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">From</div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">noreply@crms.ph</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      {(onClick || onEdit || onRemove) && (
        <RowActions onView={onClick ?? (() => {})} onEdit={onEdit ?? (() => {})} onRemove={onRemove ?? (() => {})} alwaysVisible />
      )}
    </div>
  );
}

// ── Order History Item ────────────────────────────────────────────────────────

export function OrderHistoryItem({ order, onClick, onEdit, onRemove }: {
  order: Order; onClick: () => void; onEdit: () => void; onRemove: () => void;
}) {
  const st = ORDER_STATUS_STYLE[order.status] ?? ORDER_STATUS_STYLE.processing;
  return (
    <div className="flex gap-3 py-3 border-b border-gray-100 dark:border-gray-800 last:border-0 group">
      <div className="mt-1 flex-shrink-0 w-7 h-7 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
        <i className="ti ti-shopping-bag text-gray-500 dark:text-gray-400" style={{ fontSize: 13 }} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={onClick} className="text-sm font-semibold text-gray-800 dark:text-gray-100 hover:text-brand-600 dark:hover:text-brand-400 transition-colors text-left">{order.product}</button>
          <span className="text-xs text-gray-400 dark:text-gray-500">{order.date}</span>
          <i className="ti ti-external-link text-gray-300 dark:text-gray-600" style={{ fontSize: 11 }} />
        </div>
        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
          <span className="text-xs text-gray-500 dark:text-gray-400 truncate">{order.id}</span>
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full" style={{ background: st.bg, color: st.color }}>
            {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
          </span>
          <span className="text-sm font-bold text-gray-700 dark:text-gray-300 ml-auto">{order.amount}</span>
        </div>
      </div>
      <RowActions onView={onClick} onEdit={onEdit} onRemove={onRemove} alwaysVisible />
    </div>
  );
}