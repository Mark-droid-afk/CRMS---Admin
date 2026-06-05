"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import type { Customer, CustomerType, ConcernStatus, Order, Feedback } from "./types";

// ── Types ─────────────────────────────────────────────────────────────────────

interface CustomerDetailProps {
  customer:               Customer;
  onBack:                 () => void;
  onUpdate?:              (updated: Customer) => void;
  onConcernStatusChange?: (concernId: string, status: ConcernStatus) => void;
  onDelete?:              (id: number) => void;
  onNavigateToSupport?:   (customerId: number) => void;
}

type DetailTab  = "overview" | "marketing" | "orders" | "feedback";
type ToastType  = "success" | "error";
type NotesView  = "write" | "saved";

interface SavedNote {
  id:        string;
  text:      string;
  createdAt: string;
  author:    string;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const TYPE_LABEL: Record<CustomerType, string> = {
  vip:           "VIP",
  active:        "Active",
  inactive:      "Inactive",
  lead:          "Lead",
  institutional: "Institutional",
};

const TYPE_STYLE: Record<CustomerType, { bg: string; color: string }> = {
  vip:           { bg: "#FAEEDA", color: "#633806" },
  active:        { bg: "#EEEDFE", color: "#3C3489" },
  inactive:      { bg: "#E1F5EE", color: "#085041" },
  lead:          { bg: "#F1EFE8", color: "#444441" },
  institutional: { bg: "#FCEBEB", color: "#791F1F" },
};

const ORDER_STATUS_STYLE: Record<string, { bg: string; color: string }> = {
  delivered:  { bg: "#EAF3DE", color: "#27500A" },
  processing: { bg: "#E6F1FB", color: "#0C447C" },
  refunded:   { bg: "#FAEEDA", color: "#633806" },
  cancelled:  { bg: "#FCEBEB", color: "#791F1F" },
};

const TABS: { key: DetailTab; label: string }[] = [
  { key: "overview",  label: "Overview"  },
  { key: "marketing", label: "Marketing" },
  { key: "orders",    label: "Orders"    },
  { key: "feedback",  label: "Feedback"  },
];

const CONTACT_OWNERS = [
  "— Assign owner —",
  "Ana Reyes",
  "Carlo Mendoza",
  "Diana Santos",
  "Eduardo Cruz",
  "Fiona Lim",
  "Gilbert Torres",
];

const TYPE_ICON_MAP: Record<string, string> = {
  complaint: "ti-alert-circle",
  inquiry:   "ti-help-circle",
  request:   "ti-clipboard",
  email:     "ti-mail",
  marketing: "ti-speakerphone",
  note:      "ti-notes",
};

const TYPE_COLOR_MAP: Record<string, { bg: string; color: string }> = {
  complaint: { bg: "#FCEBEB", color: "#791F1F" },
  inquiry:   { bg: "#EEEDFE", color: "#3C3489" },
  request:   { bg: "#E6F1FB", color: "#0C447C" },
  marketing: { bg: "#E1F5EE", color: "#085041" },
  email:     { bg: "#E1F5EE", color: "#085041" },
  note:      { bg: "#FAEEDA", color: "#633806" },
};

const DEFAULT_TYPE_STYLE  = { bg: "#F1EFE8", color: "#444441" };
const CUSTOMER_TYPES: CustomerType[] = ["vip", "active", "inactive", "lead", "institutional"];

const QUICK_CHIPS = [
  "Follow up needed",
  "High priority",
  "Awaiting reply",
  "VIP — handle with care",
  "Escalate if unresolved",
];

// ── Helpers ───────────────────────────────────────────────────────────────────

function getActivityIcon(type: string): string {
  const key = Object.keys(TYPE_ICON_MAP).find((k) => type.toLowerCase().includes(k));
  return key ? TYPE_ICON_MAP[key] : "ti-activity";
}

function getActivityStyle(type: string): { bg: string; color: string } {
  const key = Object.keys(TYPE_COLOR_MAP).find((k) => type.toLowerCase().includes(k));
  return key ? TYPE_COLOR_MAP[key] : DEFAULT_TYPE_STYLE;
}

function getFeedbackRating(f: Feedback):  number { return (f as any).rating  ?? (f as any).score  ?? (f as any).stars  ?? 0; }
function getFeedbackComment(f: Feedback): string  { return (f as any).comment ?? (f as any).review ?? (f as any).message ?? (f as any).text ?? ""; }
function getFeedbackDate(f: Feedback):    string  { return (f as any).date    ?? (f as any).createdAt ?? ""; }
function getFeedbackProduct(f: Feedback): string  { return (f as any).product ?? (f as any).item ?? ""; }
function getFeedbackId(f: Feedback, i: number): string { return (f as any).id ?? String(i); }

function formatNoteDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) +
    " · " + d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

// ── Toast ─────────────────────────────────────────────────────────────────────

function Toast({ type, message, onDismiss }: { type: ToastType; message: string; onDismiss: () => void }) {
  useEffect(() => { const t = setTimeout(onDismiss, 3500); return () => clearTimeout(t); }, [onDismiss]);
  const isSuccess = type === "success";
  return createPortal(
    <div
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] flex items-center gap-3 px-4 py-3 rounded-2xl shadow-2xl text-sm font-medium"
      style={{ animation: "toastIn 0.25s ease both", minWidth: 260, background: isSuccess ? "#111827" : "#7f1d1d", color: "#fff" }}
    >
      <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: isSuccess ? "#22c55e" : "#ef4444" }}>
        <i className={`ti ${isSuccess ? "ti-check" : "ti-x"} text-white`} style={{ fontSize: 14 }} />
      </div>
      <span>{message}</span>
      <button onClick={onDismiss} className="ml-auto text-white/60 hover:text-white transition-colors">
        <i className="ti ti-x" style={{ fontSize: 14 }} />
      </button>
      <style>{`@keyframes toastIn { from { opacity:0; transform:translate(-50%,12px); } to { opacity:1; transform:translate(-50%,0); } }`}</style>
    </div>,
    document.body
  );
}

// ── Delete Modal ──────────────────────────────────────────────────────────────

function DeleteModal({ name, onConfirm, onCancel }: { name: string; onConfirm: () => void; onCancel: () => void }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onCancel]);
  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 px-4" onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-sm p-7 shadow-2xl">
        <div className="w-12 h-12 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center mb-5">
          <i className="ti ti-trash text-red-500" style={{ fontSize: 22 }} />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Delete</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-7">
          <strong className="text-gray-900 dark:text-gray-100">{name}</strong> will be removed and cannot be recovered.
        </p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-3 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
          <button onClick={onConfirm} className="flex-1 py-3 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-medium transition-colors">Delete</button>
        </div>
      </div>
    </div>,
    document.body
  );
}

// ── Navigate to Support Modal ─────────────────────────────────────────────────

function NavigateToSupportModal({ customerName, concernSubject, onConfirm, onCancel }: {
  customerName: string; concernSubject: string; onConfirm: () => void; onCancel: () => void;
}) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onCancel]);
  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 px-4" onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-sm p-7 shadow-2xl" style={{ animation: "scaleIn 0.18s ease both" }}>
        <div className="w-12 h-12 rounded-full bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center mb-5">
          <i className="ti ti-headset text-brand-500" style={{ fontSize: 22 }} />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Go to Support?</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">You're about to open the support conversation for:</p>
        <div className="bg-gray-50 dark:bg-gray-800/60 rounded-xl px-4 py-3 mb-7 flex flex-col gap-1.5">
          <div className="flex items-start justify-between gap-3">
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Customer</span>
            <span className="text-xs font-medium text-gray-700 dark:text-gray-300 text-right">{customerName}</span>
          </div>
          <div className="flex items-start justify-between gap-3">
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Concern</span>
            <span className="text-xs font-medium text-gray-700 dark:text-gray-300 text-right break-words max-w-[180px]">{concernSubject}</span>
          </div>
        </div>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-3 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
          <button onClick={onConfirm} className="flex-1 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium transition-colors inline-flex items-center justify-center gap-2">
            <i className="ti ti-arrow-right" style={{ fontSize: 14 }} />Go to Support
          </button>
        </div>
      </div>
      <style>{`@keyframes scaleIn { from { opacity:0; transform:scale(0.95); } to { opacity:1; transform:scale(1); } }`}</style>
    </div>,
    document.body
  );
}

// ── Order Modal ───────────────────────────────────────────────────────────────

function OrderModal({ order, onClose }: { order: Order; onClose: () => void }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onClose]);
  const st = ORDER_STATUS_STYLE[order.status] ?? ORDER_STATUS_STYLE.processing;
  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 px-4" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-sm shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between px-6 pt-6 pb-4">
          <div className="flex-1 pr-4">
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">{order.id}</p>
            <h3 className="text-base font-semibold text-gray-900 dark:text-white leading-snug">{order.product}</h3>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex-shrink-0">
            <i className="ti ti-x" style={{ fontSize: 16 }} />
          </button>
        </div>
        <div className="mx-6 border-t border-gray-100 dark:border-gray-800" />
        <div className="px-6 py-5 flex flex-col gap-3">
          {[
            { label: "Date",   value: order.date,   bold: false },
            { label: "Amount", value: order.amount, bold: true  },
          ].map((r) => (
            <div key={r.label} className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">{r.label}</span>
              <span className={`text-sm ${r.bold ? "font-bold text-gray-900 dark:text-white" : "font-medium text-gray-800 dark:text-gray-200"}`}>{r.value}</span>
            </div>
          ))}
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Status</span>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: st.bg, color: st.color }}>
              {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
            </span>
          </div>
        </div>
        <div className="px-6 pb-6">
          <button onClick={onClose} className="w-full py-2.5 text-sm font-medium rounded-xl border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Close</button>
        </div>
      </div>
    </div>,
    document.body
  );
}

// ── Activity Modal ────────────────────────────────────────────────────────────

function ActivityModal({ item, onClose }: { item: { type: string; date: string; text: string }; onClose: () => void }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onClose]);
  const icon      = getActivityIcon(item.type);
  const typeStyle = getActivityStyle(item.type);
  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 px-4" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-md shadow-2xl overflow-hidden" style={{ animation: "slideUp 0.2s ease both" }}>
        <div className="flex items-center justify-between px-6 pt-6 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: typeStyle.bg }}>
              <i className={`ti ${icon}`} style={{ fontSize: 18, color: typeStyle.color }} />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-widest" style={{ color: typeStyle.color }}>{item.type}</span>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{item.date}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <i className="ti ti-x" style={{ fontSize: 16 }} />
          </button>
        </div>
        <div className="mx-6 border-t border-gray-100 dark:border-gray-800" />
        <div className="px-6 py-5">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Activity Detail</p>
          <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{item.text}</p>
        </div>
        <div className="px-6 pb-6">
          <button onClick={onClose} className="w-full py-2.5 text-sm font-medium rounded-xl border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Close</button>
        </div>
      </div>
      <style>{`@keyframes slideUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }`}</style>
    </div>,
    document.body
  );
}

// ── Delete Note Confirm Modal ─────────────────────────────────────────────────

function DeleteNoteModal({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    document.addEventListener("keydown", h);
    return () => { document.removeEventListener("keydown", h); };
  }, [onCancel]);
  return createPortal(
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 px-4" onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-sm p-7 shadow-2xl" style={{ animation: "scaleIn 0.18s ease both" }}>
        <div className="w-12 h-12 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center mb-5">
          <i className="ti ti-trash text-red-500" style={{ fontSize: 22 }} />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Delete note?</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-7">This note will be permanently removed and cannot be recovered.</p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-3 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
          <button onClick={onConfirm} className="flex-1 py-3 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-medium transition-colors">Delete</button>
        </div>
      </div>
      <style>{`@keyframes scaleIn { from { opacity:0; transform:scale(0.95); } to { opacity:1; transform:scale(1); } }`}</style>
    </div>,
    document.body
  );
}

// ── Row Action Menu ───────────────────────────────────────────────────────────

function RowActions({ onView, onEdit, onRemove, alwaysVisible }: { onView: () => void; onEdit: () => void; onRemove: () => void; alwaysVisible?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  return (
    <div className="relative flex-shrink-0" ref={ref}>
      <button
        onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
        className={`w-6 h-6 flex items-center justify-center rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${alwaysVisible ? "opacity-100 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200" : "opacity-0 group-hover:opacity-100 text-gray-400 hover:text-gray-600"}`}
        title="Actions"
      >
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

// ── Confirm Remove Modal ──────────────────────────────────────────────────────

function ConfirmRemoveModal({ label, onConfirm, onCancel }: { label: string; onConfirm: () => void; onCancel: () => void }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onCancel]);
  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 px-4" onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-sm p-7 shadow-2xl" style={{ animation: "scaleIn 0.18s ease both" }}>
        <div className="w-12 h-12 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center mb-5">
          <i className="ti ti-trash text-red-500" style={{ fontSize: 22 }} />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Remove item?</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-7">
          <strong className="text-gray-800 dark:text-gray-100">{label}</strong> will be removed and cannot be recovered.
        </p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-3 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
          <button onClick={onConfirm} className="flex-1 py-3 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-medium transition-colors">Remove</button>
        </div>
      </div>
      <style>{`@keyframes scaleIn { from { opacity:0; transform:scale(0.95); } to { opacity:1; transform:scale(1); } }`}</style>
    </div>,
    document.body
  );
}

// ── Edit Activity Modal ───────────────────────────────────────────────────────

function EditActivityModal({ item, onSave, onClose }: {
  item: { type: string; date: string; text: string };
  onSave: (updated: { type: string; date: string; text: string }) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState({ type: item.type, date: item.date, text: item.text });
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onClose]);
  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 px-4" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-md shadow-2xl overflow-hidden" style={{ animation: "slideUp 0.2s ease both" }}>
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
          <h3 className="text-base font-semibold text-gray-900 dark:text-white">Edit Activity</h3>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <i className="ti ti-x" style={{ fontSize: 16 }} />
          </button>
        </div>
        <div className="px-6 py-5 flex flex-col gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Type</label>
            <input value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Date</label>
            <input value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Description</label>
            <textarea value={form.text} onChange={(e) => setForm((f) => ({ ...f, text: e.target.value }))} rows={3}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition resize-none" />
          </div>
        </div>
        <div className="flex gap-3 px-6 pb-6">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">Cancel</button>
          <button onClick={() => { onSave(form); onClose(); }} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 transition-colors inline-flex items-center justify-center gap-2">
            <i className="ti ti-device-floppy" style={{ fontSize: 14 }} />Save changes
          </button>
        </div>
      </div>
      <style>{`@keyframes slideUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }`}</style>
    </div>,
    document.body
  );
}

// ── Edit Order Modal ──────────────────────────────────────────────────────────

function EditOrderModal({ order, onSave, onClose }: {
  order: Order;
  onSave: (updated: Order) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState({ product: order.product, date: order.date, amount: order.amount, status: order.status });
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onClose]);
  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 px-4" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-md shadow-2xl overflow-hidden" style={{ animation: "slideUp 0.2s ease both" }}>
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
          <h3 className="text-base font-semibold text-gray-900 dark:text-white">Edit Order</h3>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <i className="ti ti-x" style={{ fontSize: 16 }} />
          </button>
        </div>
        <div className="px-6 py-5 flex flex-col gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Product</label>
            <input value={form.product} onChange={(e) => setForm((f) => ({ ...f, product: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Date</label>
              <input value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Amount</label>
              <input value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Status</label>
            <div className="relative">
              <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as Order["status"] }))}
                className="w-full appearance-none pl-3.5 pr-9 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 cursor-pointer transition">
                <option value="delivered">Delivered</option>
                <option value="processing">Processing</option>
                <option value="refunded">Refunded</option>
                <option value="cancelled">Cancelled</option>
              </select>
              <i className="ti ti-chevron-down absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 13 }} />
            </div>
          </div>
        </div>
        <div className="flex gap-3 px-6 pb-6">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">Cancel</button>
          <button onClick={() => { onSave({ ...order, ...form }); onClose(); }} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 transition-colors inline-flex items-center justify-center gap-2">
            <i className="ti ti-device-floppy" style={{ fontSize: 14 }} />Save changes
          </button>
        </div>
      </div>
      <style>{`@keyframes slideUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }`}</style>
    </div>,
    document.body
  );
}

// ── Notes Drawer ──────────────────────────────────────────────────────────────

function NotesDrawer({ open, customerName, notes, onClose, onSave, onDelete }: {
  open: boolean; customerName: string; notes: SavedNote[];
  onClose: () => void; onSave: (text: string) => void; onDelete: (id: string) => void;
}) {
  const [view,           setView]           = useState<NotesView>("write");
  const [noteText,       setNoteText]       = useState("");
  const [deletingNoteId, setDeletingNoteId] = useState<string | null>(null);
  const [expandedIds,    setExpandedIds]    = useState<Set<string>>(new Set());
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const maxChars    = 1000;
  const charCount   = noteText.length;
  const isNearLimit = charCount >= maxChars * 0.85;
  const isAtLimit   = charCount >= maxChars;
  const PREVIEW_LEN = 200;

  useEffect(() => {
    if (open && view === "write") { const t = setTimeout(() => textareaRef.current?.focus(), 300); return () => clearTimeout(t); }
  }, [open, view]);
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; return () => { document.body.style.overflow = ""; }; }, [open]);
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [open, onClose]);

  function handleSave() {
    const trimmed = noteText.trim();
    if (!trimmed) return;
    onSave(trimmed);
    setNoteText("");
    setView("saved");
  }

  function toggleExpand(id: string) {
    setExpandedIds((prev) => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next; });
  }

  return createPortal(
    <>
      <div aria-hidden="true" onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 9990, background: "rgba(0,0,0,0.38)", opacity: open ? 1 : 0, pointerEvents: open ? "auto" : "none", transition: "opacity 0.25s ease" }} />
      <div role="dialog" aria-modal="true" aria-label="Customer notes"
        style={{ position: "fixed", top: 0, right: 0, bottom: 0, zIndex: 9991, width: "min(460px, 95vw)", transform: open ? "translateX(0)" : "translateX(100%)", transition: "transform 0.28s cubic-bezier(0.4,0,0.2,1)", display: "flex", flexDirection: "column" }}
        className="bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-gray-700 shadow-2xl"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center flex-shrink-0">
              <i className="ti ti-notes text-amber-500" style={{ fontSize: 17 }} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-gray-900 dark:text-white leading-none">Notes</p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 truncate">{customerName}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex-shrink-0" aria-label="Close notes">
            <i className="ti ti-x" style={{ fontSize: 15 }} />
          </button>
        </div>
        <div className="flex items-center gap-1 px-5 py-3 border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
          {(["write", "saved"] as NotesView[]).map((v) => (
            <button key={v} onClick={() => setView(v)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors ${view === v ? "bg-gray-900 dark:bg-white text-white dark:text-gray-900" : "text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"}`}>
              <i className={`ti ${v === "write" ? "ti-pencil" : "ti-bookmarks"}`} style={{ fontSize: 13 }} />
              {v === "write" ? "Write" : "Saved"}
              {v === "saved" && notes.length > 0 && (
                <span className={`inline-flex items-center justify-center w-4 h-4 rounded-full text-[9px] font-bold ${view === "saved" ? "bg-white/20 text-white dark:bg-gray-900/20 dark:text-gray-900" : "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400"}`}>
                  {notes.length > 9 ? "9+" : notes.length}
                </span>
              )}
            </button>
          ))}
        </div>

        {view === "write" && (
          <>
            <div className="flex-1 flex flex-col gap-3 p-5 overflow-y-auto">
              <div className="flex items-start gap-2.5 px-3.5 py-2.5 bg-blue-50 dark:bg-blue-900/15 border border-blue-100 dark:border-blue-800/50 rounded-xl">
                <i className="ti ti-lock text-blue-400 dark:text-blue-500 flex-shrink-0 mt-px" style={{ fontSize: 13 }} />
                <p className="text-xs text-blue-600 dark:text-blue-400 leading-relaxed">Notes are private and only visible to your team.</p>
              </div>
              <div className="flex flex-col flex-1">
                <textarea ref={textareaRef} value={noteText} onChange={(e) => setNoteText(e.target.value.slice(0, maxChars))}
                  placeholder={`Write a note about ${customerName.split(" ")[0]}…`} maxLength={maxChars}
                  className={`w-full flex-1 min-h-[220px] resize-none text-sm text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-800/60 border rounded-xl px-4 py-3 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 transition leading-relaxed ${isAtLimit ? "border-orange-300 dark:border-orange-700 focus:ring-orange-400/30 focus:border-orange-400" : "border-gray-200 dark:border-gray-700 focus:ring-brand-500/30 focus:border-brand-500"}`} />
                <div className="flex items-center justify-end mt-1.5">
                  <span className={`text-xs tabular-nums ${isAtLimit ? "text-orange-500 font-semibold" : isNearLimit ? "text-amber-500" : "text-gray-400 dark:text-gray-500"}`}>{charCount}/{maxChars}</span>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <p className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-widest">Quick insert</p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_CHIPS.map((chip) => (
                    <button key={chip} onClick={() => { const sep = noteText && !noteText.endsWith("\n") ? "\n" : ""; setNoteText((noteText + sep + chip).slice(0, maxChars)); textareaRef.current?.focus(); }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
                      <i className="ti ti-plus" style={{ fontSize: 10 }} />{chip}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-t border-gray-100 dark:border-gray-800 flex-shrink-0 bg-gray-50/60 dark:bg-gray-800/30">
              <button onClick={() => { setNoteText(""); textareaRef.current?.focus(); }} disabled={!noteText}
                className="px-4 py-2.5 text-sm font-medium rounded-xl border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">Clear</button>
              <div className="flex items-center gap-2">
                <button onClick={onClose} className="px-4 py-2.5 text-sm font-medium rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">Discard</button>
                <button onClick={handleSave} disabled={!noteText.trim()} className="px-5 py-2.5 text-sm font-semibold rounded-xl bg-brand-600 hover:bg-brand-700 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-2">
                  <i className="ti ti-device-floppy" style={{ fontSize: 14 }} />Save note
                </button>
              </div>
            </div>
          </>
        )}

        {view === "saved" && (
          <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest">{notes.length} {notes.length === 1 ? "note" : "notes"}</p>
              <button onClick={() => setView("write")} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-brand-600 hover:bg-brand-700 text-white transition-colors">
                <i className="ti ti-plus" style={{ fontSize: 11 }} />New note
              </button>
            </div>
            {notes.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-4 flex-1 min-h-[280px]">
                <div className="w-14 h-14 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                  <i className="ti ti-notes text-gray-400 dark:text-gray-500" style={{ fontSize: 24 }} />
                </div>
                <div className="text-center">
                  <p className="text-sm font-semibold text-gray-600 dark:text-gray-300">No notes yet</p>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Switch to Write to add your first note.</p>
                </div>
                <button onClick={() => setView("write")} className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl bg-brand-600 hover:bg-brand-700 text-white transition-colors">
                  <i className="ti ti-pencil" style={{ fontSize: 14 }} />Write a note
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {notes.map((note) => {
                  const isLong     = note.text.length > PREVIEW_LEN;
                  const isExpanded = expandedIds.has(note.id);
                  const display    = isLong && !isExpanded ? note.text.slice(0, PREVIEW_LEN) + "…" : note.text;
                  return (
                    <div key={note.id} className="bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3.5 group" style={{ animation: "noteIn 0.2s ease both" }}>
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-5 h-5 rounded-full bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center flex-shrink-0">
                            <i className="ti ti-pencil text-amber-600 dark:text-amber-400" style={{ fontSize: 10 }} />
                          </div>
                          <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 truncate">{note.author}</span>
                          <span className="text-[11px] text-gray-400 dark:text-gray-500 whitespace-nowrap truncate">{formatNoteDate(note.createdAt)}</span>
                        </div>
                        <button onClick={() => setDeletingNoteId(note.id)}
                          className="w-6 h-6 flex items-center justify-center rounded-md text-gray-300 dark:text-gray-600 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors opacity-0 group-hover:opacity-100 flex-shrink-0" title="Delete note">
                          <i className="ti ti-trash" style={{ fontSize: 12 }} />
                        </button>
                      </div>
                      <div className="border-t border-gray-200 dark:border-gray-700 mb-2.5" />
                      <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap break-words">{display}</p>
                      {isLong && (
                        <button onClick={() => toggleExpand(note.id)} className="mt-2 text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline">
                          {isExpanded ? "Show less ↑" : "Show more ↓"}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {deletingNoteId && (
        <DeleteNoteModal onConfirm={() => { onDelete(deletingNoteId); setDeletingNoteId(null); }} onCancel={() => setDeletingNoteId(null)} />
      )}
      <style>{`@keyframes noteIn { from { opacity:0; transform:translateY(6px); } to { opacity:1; transform:translateY(0); } }`}</style>
    </>,
    document.body
  );
}

// ── History Item ──────────────────────────────────────────────────────────────

function HistoryItem({ item, onClick, onEdit, onRemove }: {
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
          <button onClick={onClick} className="text-sm font-semibold text-gray-800 dark:text-gray-100 hover:text-brand-600 dark:hover:text-brand-400 transition-colors text-left">
            {item.type}
          </button>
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

function OrderHistoryItem({ order, onClick, onEdit, onRemove }: {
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
          <button onClick={onClick} className="text-sm font-semibold text-gray-800 dark:text-gray-100 hover:text-brand-600 dark:hover:text-brand-400 transition-colors text-left">
            {order.product}
          </button>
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

// ── Star Rating ───────────────────────────────────────────────────────────────

function StarRating({ rating, max = 5 }: { rating: number; max?: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: max }).map((_, i) => (
        <i key={i} className={`ti ${i < Math.round(rating) ? "ti-star-filled text-amber-400" : "ti-star text-gray-300 dark:text-gray-600"}`} style={{ fontSize: 13 }} />
      ))}
    </div>
  );
}

// ── Feedback Tab ──────────────────────────────────────────────────────────────

function FeedbackTab({ feedback }: { feedback: Feedback[] }) {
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

// ── Main ──────────────────────────────────────────────────────────────────────

export function CustomerDetail({ customer: c, onBack, onUpdate, onConcernStatusChange, onDelete, onNavigateToSupport }: CustomerDetailProps) {

  const [activeTab,        setActiveTab]        = useState<DetailTab>("overview");
  const [moreOpen,         setMoreOpen]         = useState(false);
  const [showDelete,       setShowDelete]       = useState(false);
  const [notesOpen,        setNotesOpen]        = useState(false);
  const [toast,            setToast]            = useState<{ type: ToastType; message: string } | null>(null);
  const [selectedOrder,    setSelectedOrder]    = useState<Order | null>(null);
  const [selectedActivity, setSelectedActivity] = useState<{ type: string; date: string; text: string } | null>(null);
  const [contactOwner,     setContactOwner]     = useState(CONTACT_OWNERS[0]);
  const [mktSearch,        setMktSearch]        = useState("");
  const [mktTypeFilter,    setMktTypeFilter]    = useState("all");
  const [mktSort,          setMktSort]          = useState<"newest" | "oldest">("newest");
  const [ordSearch,        setOrdSearch]        = useState("");
  const [ordStatusFilter,  setOrdStatusFilter]  = useState("all");
  const [ordSort,          setOrdSort]          = useState<"newest" | "oldest" | "amount-high" | "amount-low">("newest");
  const [supportNavTarget, setSupportNavTarget] = useState<{ concernSubject: string } | null>(null);

  // ── Customer type (only editable field in info panel) ──
  const [customerType, setCustomerType] = useState<CustomerType>(c.type);
  useEffect(() => { setCustomerType(c.type); }, [c.id]);

  // ── Row action states ──
  const [editingActivity,  setEditingActivity]  = useState<{ type: string; date: string; text: string } | null>(null);
  const [editingOrder,     setEditingOrder]     = useState<Order | null>(null);
  const [removingLabel,    setRemovingLabel]    = useState<string | null>(null);
  const [removingKind,     setRemovingKind]     = useState<"activity" | "order" | null>(null);
  const [removingIndex,    setRemovingIndex]    = useState<number | null>(null);

  // ── Local mutable interaction / order lists ──
  const [localInteractions, setLocalInteractions] = useState(() => [...c.interactions]);
  const [localOrders,       setLocalOrders]       = useState(() => [...c.orders]);

  useEffect(() => { setLocalInteractions([...c.interactions]); }, [c.id]);
  useEffect(() => { setLocalOrders([...c.orders]); }, [c.id]);

  // ── Notes ──
  const notesKey = `customer_notes_${c.id}`;
  const [notes, setNotes] = useState<SavedNote[]>(() => {
    if (typeof window !== "undefined") {
      try { const r = localStorage.getItem(notesKey); return r ? JSON.parse(r) : []; } catch { return []; }
    }
    return [];
  });
  useEffect(() => { try { localStorage.setItem(notesKey, JSON.stringify(notes)); } catch {} }, [notes, notesKey]);
  useEffect(() => { try { const r = localStorage.getItem(notesKey); setNotes(r ? JSON.parse(r) : []); } catch { setNotes([]); } }, [c.id]);

  function handleNoteSave(text: string) {
    const n: SavedNote = { id: `note_${Date.now()}_${Math.random().toString(36).slice(2)}`, text, createdAt: new Date().toISOString(), author: "You" };
    setNotes((prev) => [n, ...prev]);
    setToast({ type: "success", message: "Note saved successfully." });
  }
  function handleNoteDelete(id: string) { setNotes((prev) => prev.filter((n) => n.id !== id)); setToast({ type: "success", message: "Note deleted." }); }

  const moreRef   = useRef<HTMLDivElement>(null);
  const typeStyle = TYPE_STYLE[customerType] ?? TYPE_STYLE.lead;

  useEffect(() => {
    const h = (e: MouseEvent) => { if (moreRef.current && !moreRef.current.contains(e.target as Node)) setMoreOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const mktInteractionTypes = useMemo(() => Array.from(new Set(localInteractions.map((i) => i.type))), [localInteractions]);

  const filteredInteractions = useMemo(() => {
    let items = [...localInteractions];
    if (mktSearch.trim()) { const q = mktSearch.toLowerCase(); items = items.filter((i) => i.type.toLowerCase().includes(q) || i.text.toLowerCase().includes(q)); }
    if (mktTypeFilter !== "all") items = items.filter((i) => i.type === mktTypeFilter);
    if (mktSort === "oldest") items = items.reverse();
    return items;
  }, [localInteractions, mktSearch, mktTypeFilter, mktSort]);

  const filteredOrders = useMemo(() => {
    let items = [...localOrders];
    if (ordSearch.trim()) { const q = ordSearch.toLowerCase(); items = items.filter((o) => o.product.toLowerCase().includes(q) || o.id.toLowerCase().includes(q)); }
    if (ordStatusFilter !== "all") items = items.filter((o) => o.status === ordStatusFilter);
    switch (ordSort) {
      case "oldest":      items = items.reverse(); break;
      case "amount-high": items = items.sort((a, b) => parseFloat(b.amount.replace(/[^\d.]/g, "")) - parseFloat(a.amount.replace(/[^\d.]/g, ""))); break;
      case "amount-low":  items = items.sort((a, b) => parseFloat(a.amount.replace(/[^\d.]/g, "")) - parseFloat(b.amount.replace(/[^\d.]/g, ""))); break;
    }
    return items;
  }, [localOrders, ordSearch, ordStatusFilter, ordSort]);

  function handleDeleteConfirmed() {
    setShowDelete(false);
    try { onDelete?.(c.id); setToast({ type: "success", message: `${c.firstname} ${c.lastname} was deleted.` }); }
    catch { setToast({ type: "error", message: "Failed to delete customer. Please try again." }); }
  }

  function handleSupportNavConfirmed() { setSupportNavTarget(null); onNavigateToSupport?.(c.id); }

  function handleActivityEdit(updated: { type: string; date: string; text: string }) {
    setLocalInteractions((prev) => prev.map((i) => i === editingActivity ? updated : i));
    setToast({ type: "success", message: "Activity updated." });
  }

  function handleActivityRemoveConfirm() {
    if (removingIndex === null) return;
    setLocalInteractions((prev) => prev.filter((_, i) => i !== removingIndex));
    setRemovingLabel(null); setRemovingKind(null); setRemovingIndex(null);
    setToast({ type: "success", message: "Activity removed." });
  }

  function handleOrderEdit(updated: Order) {
    setLocalOrders((prev) => prev.map((o) => o.id === updated.id ? updated : o));
    setToast({ type: "success", message: "Order updated." });
  }

  function handleOrderRemoveConfirm() {
    if (removingIndex === null) return;
    setLocalOrders((prev) => prev.filter((_, i) => i !== removingIndex));
    setRemovingLabel(null); setRemovingKind(null); setRemovingIndex(null);
    setToast({ type: "success", message: "Order removed." });
  }

  const concerns = c.concerns ?? [];

  return (
    <>
      <div style={{ animation: "fadeSlideIn 0.2s ease both" }}>

        {/* ── Header ── */}
        <div className="w-full bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 sticky top-0 z-30">
          <div className="flex items-center gap-2 px-4 sm:px-6 h-12 min-w-0">
            <button onClick={onBack} className="flex items-center justify-center w-8 h-8 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex-shrink-0" aria-label="Go back">
              <i className="ti ti-arrow-left" style={{ fontSize: 16 }} />
            </button>
            <div className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold flex-shrink-0" style={{ background: "#E1F5EE", color: "#085041" }}>
              {c.initials}
            </div>
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <span className="text-sm font-semibold text-gray-900 dark:text-white truncate">{c.firstname} {c.lastname}</span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold flex-shrink-0 hidden xs:inline-flex" style={{ background: typeStyle.bg, color: typeStyle.color }}>
                {TYPE_LABEL[customerType]}
              </span>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0 ml-auto">
              <button onClick={() => setNotesOpen(true)} className="relative w-8 h-8 flex items-center justify-center rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors" title="Notes" aria-label="Open notes">
                <i className="ti ti-pencil" style={{ fontSize: 14 }} />
                {notes.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-[15px] h-[15px] bg-amber-400 text-white text-[8px] font-bold rounded-full flex items-center justify-center leading-none">
                    {notes.length > 9 ? "9+" : notes.length}
                  </span>
                )}
              </button>
              <button onClick={() => onNavigateToSupport?.(c.id)} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors" title="View support conversation">
                <i className="ti ti-mail" style={{ fontSize: 14 }} />
              </button>
              <div className="w-px h-4 bg-gray-200 dark:bg-gray-700 mx-0.5 flex-shrink-0" />
              <div className="relative" ref={moreRef}>
                <button onClick={() => setMoreOpen((v) => !v)} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors" title="More options">
                  <i className="ti ti-dots" style={{ fontSize: 14 }} />
                </button>
                {moreOpen && (
                  <div className="absolute right-0 top-full mt-1 w-52 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl z-50 py-1 overflow-hidden">
                    <button onClick={() => { setMoreOpen(false); setShowDelete(true); }} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors text-left">
                      <i className="ti ti-trash" style={{ fontSize: 15 }} />Delete
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Tab bar */}
          <div className="flex overflow-x-auto scrollbar-hide -mb-px px-4 sm:px-6">
            {TABS.map((tab) => (
              <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                className={`py-2.5 px-4 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${activeTab === tab.key ? "border-brand-500 text-brand-600 dark:text-brand-400" : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"}`}>
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Tab Content ── */}
        <div className="bg-white dark:bg-gray-900 pb-8 px-4 sm:px-6 pt-4">

          {/* ══ OVERVIEW ══ */}
          {activeTab === "overview" && (
            <div className="flex flex-col lg:flex-row gap-3">

              {/* Left sidebar — Information panel */}
              <div className="w-full lg:w-60 lg:flex-shrink-0 flex flex-col gap-3">
                <div className="bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3.5">

                  {/* Panel header */}
                  <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-gray-200 dark:border-gray-700">
                    <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest">Information</span>
                  </div>

                  {/* Fields */}
                  <div className="grid grid-cols-2 lg:grid-cols-1 gap-3">

                    {/* Lastname */}
                    <div>
                      <div className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-0.5">Lastname</div>
                      <div className="text-sm font-medium text-gray-800 dark:text-gray-200">
                        {c.lastname || <span className="text-gray-300 dark:text-gray-600 italic">—</span>}
                      </div>
                    </div>

                    {/* Firstname */}
                    <div>
                      <div className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-0.5">Firstname</div>
                      <div className="text-sm font-medium text-gray-800 dark:text-gray-200">
                        {c.firstname || <span className="text-gray-300 dark:text-gray-600 italic">—</span>}
                      </div>
                    </div>

                    {/* Email */}
                    <div className="col-span-2 lg:col-span-1">
                      <div className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-0.5">Email</div>
                      <div className="text-sm font-medium break-words" style={{ color: "#5c6ef8" }}>
                        {c.email || <span className="text-gray-300 dark:text-gray-600 italic" style={{ color: "inherit" }}>—</span>}
                      </div>
                    </div>

                    {/* Phone */}
                    <div>
                      <div className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-0.5">Phone</div>
                      <div className="text-sm font-medium text-gray-800 dark:text-gray-200">
                        {c.phone || <span className="text-gray-300 dark:text-gray-600 italic">—</span>}
                      </div>
                    </div>

                    {/* Location */}
                    <div>
                      <div className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-0.5">Location</div>
                      <div className="text-sm font-medium text-gray-800 dark:text-gray-200">
                        {c.location || <span className="text-gray-300 dark:text-gray-600 italic">—</span>}
                      </div>
                    </div>

                    {/* Joined */}
                    <div>
                      <div className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-0.5">Joined</div>
                      <div className="text-sm font-medium text-gray-800 dark:text-gray-200">{c.created}</div>
                    </div>

                    {/* Customer type — only editable field */}
                    <div>
                      <div className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1.5">Customer type</div>
                      <div className="relative">
                        <select
                          value={customerType}
                          onChange={(e) => {
                            const t = e.target.value as CustomerType;
                            setCustomerType(t);
                            onUpdate?.({ ...c, type: t });
                          }}
                          className="w-full appearance-none pl-2.5 pr-7 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/30 cursor-pointer transition"
                        >
                          {CUSTOMER_TYPES.map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
                        </select>
                        <i className="ti ti-chevron-down absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 11 }} />
                      </div>
                    </div>
                  </div>

                  {/* Contact owner */}
                  <div className="mt-3">
                    <div className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1.5">Contact owner</div>
                    <div className="relative">
                      <select value={contactOwner} onChange={(e) => setContactOwner(e.target.value)}
                        className="text-sm px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-500/30 w-full appearance-none pr-8">
                        {CONTACT_OWNERS.map((o) => <option key={o} value={o}>{o}</option>)}
                      </select>
                      <i className="ti ti-chevron-down absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 12 }} />
                    </div>
                  </div>
                </div>
              </div>

              {/* Right content */}
              <div className="flex-1 min-w-0 flex flex-col gap-3">
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { label: "Total orders", value: String(c.totalOrders),     icon: "ti-shopping-cart" },
                    { label: "Total spend",  value: c.totalSpend,              icon: "ti-currency-peso" },
                    { label: "Open tickets", value: String(c.openTickets),     icon: "ti-ticket"        },
                    { label: "Reviews",      value: String(c.feedback.length), icon: "ti-star"          },
                  ].map((m) => (
                    <div key={m.label} className="bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl p-3.5 flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide leading-tight">{m.label}</span>
                        <div className="w-6 h-6 rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 flex items-center justify-center flex-shrink-0">
                          <i className={`ti ${m.icon} text-gray-500 dark:text-gray-400`} style={{ fontSize: 13 }} />
                        </div>
                      </div>
                      <div className="text-2xl font-bold text-gray-900 dark:text-white">{m.value}</div>
                    </div>
                  ))}
                </div>

                {/* Recent Concerns */}
                <div className="bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-100">Recent Concerns</h3>
                    <span className="text-xs font-semibold text-gray-600 dark:text-gray-400 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 px-2.5 py-1 rounded-full">{concerns.length}</span>
                  </div>
                  {concerns.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-3 min-h-[180px]">
                      <div className="w-11 h-11 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                        <i className="ti ti-inbox text-gray-400 dark:text-gray-500" style={{ fontSize: 20 }} />
                      </div>
                      <div className="text-center px-6">
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">No concerns yet</p>
                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">Support tickets linked to this customer will appear here.</p>
                      </div>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-200 dark:divide-gray-700">
                      {concerns.map((concern) => (
                        <div key={concern.id} className="px-4 py-3 flex items-start justify-between gap-3 hover:bg-gray-100 dark:hover:bg-gray-800/60 transition-colors">
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-semibold text-gray-800 dark:text-gray-100 truncate">{concern.subject}</div>
                            <div className="text-xs text-gray-500 dark:text-gray-500 mt-0.5">{concern.type} · {concern.date}</div>
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <span className={`text-xs font-bold px-2.5 py-1 rounded-full uppercase tracking-wide ${
                              concern.status === "resolved" ? "bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400"
                              : concern.status === "pending" ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400"
                              : "bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400"
                            }`}>
                              {concern.status}
                            </span>
                            <button onClick={() => setSupportNavTarget({ concernSubject: concern.subject })}
                              className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-400 hover:text-brand-600 hover:bg-white dark:hover:bg-gray-900 dark:hover:text-brand-400 transition-colors">
                              <i className="ti ti-arrow-right" style={{ fontSize: 14 }} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ══ MARKETING ══ */}
          {activeTab === "marketing" && (
            <div className="flex flex-col gap-3">
              <div className="bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 flex flex-col gap-2.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="relative">
                    <select value={mktTypeFilter} onChange={(e) => setMktTypeFilter(e.target.value)}
                      className="appearance-none pl-3 pr-7 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 focus:outline-none focus:ring-1 focus:ring-brand-500 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                      <option value="all">All types</option>
                      {mktInteractionTypes.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                    <i className="ti ti-chevron-down absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 11 }} />
                  </div>
                  <div className="relative">
                    <select value={mktSort} onChange={(e) => setMktSort(e.target.value as typeof mktSort)}
                      className="appearance-none pl-3 pr-7 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 focus:outline-none focus:ring-1 focus:ring-brand-500 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                      <option value="newest">Newest first</option>
                      <option value="oldest">Oldest first</option>
                    </select>
                    <i className="ti ti-chevron-down absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 11 }} />
                  </div>
                  <span className="text-xs text-gray-400 dark:text-gray-500 ml-auto">{filteredInteractions.length} {filteredInteractions.length === 1 ? "activity" : "activities"}</span>
                </div>
                <div className="relative">
                  <i className="ti ti-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 13 }} />
                  <input type="text" placeholder="Search by activity name..." value={mktSearch} onChange={(e) => setMktSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition" />
                  {mktSearch && <button onClick={() => setMktSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"><i className="ti ti-x" style={{ fontSize: 12 }} /></button>}
                </div>
              </div>
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-2">
                {filteredInteractions.length === 0 ? (
                  <div className="py-10 text-center">
                    <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center mx-auto mb-3">
                      <i className="ti ti-speakerphone text-gray-500 dark:text-gray-400" style={{ fontSize: 22 }} />
                    </div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{localInteractions.length === 0 ? "No marketing history yet." : "No results match your filters."}</p>
                  </div>
                ) : (
                  filteredInteractions.map((item, i) => {
                    const realIndex = localInteractions.indexOf(item);
                    return (
                      <HistoryItem
                        key={i}
                        item={item}
                        onClick={() => setSelectedActivity(item)}
                        onEdit={() => setEditingActivity(item)}
                        onRemove={() => { setRemovingLabel(item.type); setRemovingKind("activity"); setRemovingIndex(realIndex); }}
                      />
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* ══ ORDERS ══ */}
          {activeTab === "orders" && (
            <div className="flex flex-col gap-3">
              <div className="bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 flex flex-col gap-2.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="relative">
                    <select value={ordStatusFilter} onChange={(e) => setOrdStatusFilter(e.target.value)}
                      className="appearance-none pl-3 pr-7 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 focus:outline-none focus:ring-1 focus:ring-brand-500 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                      <option value="all">All statuses</option>
                      <option value="delivered">Delivered</option>
                      <option value="processing">Processing</option>
                      <option value="refunded">Refunded</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                    <i className="ti ti-chevron-down absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 11 }} />
                  </div>
                  <div className="relative">
                    <select value={ordSort} onChange={(e) => setOrdSort(e.target.value as typeof ordSort)}
                      className="appearance-none pl-3 pr-7 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 focus:outline-none focus:ring-1 focus:ring-brand-500 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                      <option value="newest">Newest first</option>
                      <option value="oldest">Oldest first</option>
                      <option value="amount-high">Amount: high to low</option>
                      <option value="amount-low">Amount: low to high</option>
                    </select>
                    <i className="ti ti-chevron-down absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 11 }} />
                  </div>
                  <span className="text-xs text-gray-400 dark:text-gray-500 ml-auto">{filteredOrders.length} {filteredOrders.length === 1 ? "order" : "orders"}</span>
                </div>
                <div className="relative">
                  <i className="ti ti-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 13 }} />
                  <input type="text" placeholder="Search orders..." value={ordSearch} onChange={(e) => setOrdSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition" />
                  {ordSearch && <button onClick={() => setOrdSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"><i className="ti ti-x" style={{ fontSize: 12 }} /></button>}
                </div>
              </div>
              {filteredOrders.length === 0 ? (
                <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl py-12 flex flex-col items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                    <i className="ti ti-shopping-bag text-gray-500 dark:text-gray-400" style={{ fontSize: 22 }} />
                  </div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{localOrders.length === 0 ? "No orders yet." : "No orders match your filters."}</p>
                </div>
              ) : (
                <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-2">
                  {filteredOrders.map((order) => {
                    const realIndex = localOrders.findIndex((o) => o.id === order.id);
                    return (
                      <OrderHistoryItem
                        key={order.id}
                        order={order}
                        onClick={() => setSelectedOrder(order)}
                        onEdit={() => setEditingOrder(order)}
                        onRemove={() => { setRemovingLabel(order.product); setRemovingKind("order"); setRemovingIndex(realIndex); }}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ══ FEEDBACK ══ */}
          {activeTab === "feedback" && <FeedbackTab feedback={c.feedback ?? []} />}
        </div>
      </div>

      {/* ── Notes Drawer ── */}
      <NotesDrawer open={notesOpen} customerName={`${c.firstname} ${c.lastname}`} notes={notes} onClose={() => setNotesOpen(false)} onSave={handleNoteSave} onDelete={handleNoteDelete} />

      {/* ── Modals ── */}
      {showDelete && <DeleteModal name={`${c.firstname} ${c.lastname}`} onConfirm={handleDeleteConfirmed} onCancel={() => setShowDelete(false)} />}
      {supportNavTarget && <NavigateToSupportModal customerName={`${c.firstname} ${c.lastname}`} concernSubject={supportNavTarget.concernSubject} onConfirm={handleSupportNavConfirmed} onCancel={() => setSupportNavTarget(null)} />}
      {selectedOrder    && <OrderModal    order={selectedOrder}   onClose={() => setSelectedOrder(null)}    />}
      {selectedActivity && <ActivityModal item={selectedActivity} onClose={() => setSelectedActivity(null)} />}

      {editingActivity && <EditActivityModal item={editingActivity} onSave={handleActivityEdit} onClose={() => setEditingActivity(null)} />}
      {editingOrder    && <EditOrderModal    order={editingOrder}  onSave={handleOrderEdit}     onClose={() => setEditingOrder(null)}    />}

      {removingLabel !== null && (
        <ConfirmRemoveModal
          label={removingLabel}
          onConfirm={removingKind === "activity" ? handleActivityRemoveConfirm : handleOrderRemoveConfirm}
          onCancel={() => { setRemovingLabel(null); setRemovingKind(null); setRemovingIndex(null); }}
        />
      )}

      {toast && <Toast type={toast.type} message={toast.message} onDismiss={() => setToast(null)} />}

      <style>{`
        @keyframes fadeSlideIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        .scrollbar-hide { scrollbar-width: none; }
        .scrollbar-hide::-webkit-scrollbar { display: none; }
      `}</style>
    </>
  );
}