"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import type { Order, Customer, CustomerType, Interaction } from "@/components/types";


// ── Shared animation style ────────────────────────────────────────────────────

const ANIM = `@keyframes scaleIn { from { opacity:0; transform:scale(0.95); } to { opacity:1; transform:scale(1); } }
              @keyframes slideUp  { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }`;


// ── Type Labels ───────────────────────────────────────────────────────────────
              
const TYPE_LABEL: Record<CustomerType, string> = {
  vip: "VIP", active: "Active", inactive: "Inactive", lead: "Lead", institutional: "Institutional",
};

// ── Sanitize helpers ──────────────────────────────────────────────────────────

function sanitizePhone(value: string): string {
  return value.replace(/\D/g, "");
}

function sanitizeName(value: string): string {
  return value
    .replace(/[^a-zA-ZÀ-ÖØ-öø-ÿ' -]/g, "")
    .replace(/\s{2,}/g, " ")
    .trimStart();
}

function sanitizeText(value: string): string {
  return value.replace(/\s{2,}/g, " ").trimStart();
}

// ── Delete Modal ──────────────────────────────────────────────────────────────

export function DeleteModal({ name, onConfirm, onCancel }: { name: string; onConfirm: () => void; onCancel: () => void }) {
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

export function NavigateToSupportModal({ customerName, concernSubject, onConfirm, onCancel }: {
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
          {[{ label: "Customer", value: customerName }, { label: "Concern", value: concernSubject }].map((d) => (
            <div key={d.label} className="flex items-start justify-between gap-3">
              <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">{d.label}</span>
              <span className="text-xs font-medium text-gray-700 dark:text-gray-300 text-right break-words max-w-[180px]">{d.value}</span>
            </div>
          ))}
        </div>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-3 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
          <button onClick={onConfirm} className="flex-1 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium transition-colors inline-flex items-center justify-center gap-2">
            <i className="ti ti-arrow-right" style={{ fontSize: 14 }} />Go to Support
          </button>
        </div>
      </div>
      <style>{ANIM}</style>
    </div>,
    document.body
  );
}

// ── Order Modal ───────────────────────────────────────────────────────────────

const ORDER_STATUS_STYLE: Record<string, { bg: string; color: string }> = {
  delivered:  { bg: "#EAF3DE", color: "#27500A" },
  processing: { bg: "#E6F1FB", color: "#0C447C" },
  refunded:   { bg: "#FAEEDA", color: "#633806" },
  cancelled:  { bg: "#FCEBEB", color: "#791F1F" },
};

export function OrderModal({ order, onClose }: { order: Order; onClose: () => void }) {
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
          {[{ label: "Date", value: order.date, bold: false }, { label: "Amount", value: order.amount, bold: true }].map((r) => (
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

export function ActivityModal({ item, onClose }: { item: Interaction; onClose: () => void }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onClose]);

  const TYPE_COLOR_MAP: Record<string, { bg: string; color: string }> = {
    complaint: { bg: "#FCEBEB", color: "#791F1F" }, inquiry:   { bg: "#EEEDFE", color: "#3C3489" },
    request:   { bg: "#E6F1FB", color: "#0C447C" }, marketing: { bg: "#E1F5EE", color: "#085041" },
    email:     { bg: "#E1F5EE", color: "#085041" }, note:      { bg: "#FAEEDA", color: "#633806" },
  };
  const TYPE_ICON_MAP: Record<string, string> = {
    complaint: "ti-alert-circle", inquiry: "ti-help-circle", request: "ti-clipboard",
    email: "ti-mail", marketing: "ti-speakerphone", note: "ti-notes",
  };
  const CHANNEL_ICON: Record<string, string> = {
    email: "ti-mail", sms: "ti-message", facebook: "ti-brand-facebook",
    instagram: "ti-brand-instagram", tiktok: "ti-brand-tiktok", "in-app": "ti-device-mobile",
    phone: "ti-phone", other: "ti-dots",
  };
  const CHANNEL_LABEL: Record<string, string> = {
    email: "Email", sms: "SMS", facebook: "Facebook", instagram: "Instagram",
    tiktok: "TikTok", "in-app": "In-App", phone: "Phone", other: "Other",
  };

  function formatSentAt(iso: string): string {
    try { return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }); }
    catch { return iso; }
  }

  const key       = Object.keys(TYPE_COLOR_MAP).find((k) => item.type.toLowerCase().includes(k));
  const typeStyle = key ? TYPE_COLOR_MAP[key] : { bg: "#F1EFE8", color: "#444441" };
  const iconKey   = Object.keys(TYPE_ICON_MAP).find((k) => item.type.toLowerCase().includes(k));
  const icon      = iconKey ? TYPE_ICON_MAP[iconKey] : "ti-activity";
  const chIcon    = CHANNEL_ICON[item.channel ?? "other"] ?? "ti-dots";
  const chLabel   = CHANNEL_LABEL[item.channel ?? "other"] ?? (item.channel ?? "—");

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 px-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-md shadow-2xl overflow-hidden"
        style={{ animation: "slideUp 0.2s ease both" }}>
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
        {item.title && (
          <div className="px-6 pt-4 pb-1">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Title</p>
            <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">{item.title}</p>
          </div>
        )}
        <div className="px-6 py-4 grid grid-cols-2 gap-3">
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Interaction Type</p>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold" style={{ background: typeStyle.bg, color: typeStyle.color }}>{item.type}</span>
          </div>
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Channel</p>
            {item.channel ? (
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300">
                <i className={`ti ${chIcon} text-gray-500`} style={{ fontSize: 13 }} />{chLabel}
              </span>
            ) : <span className="text-sm text-gray-400 dark:text-gray-500">—</span>}
          </div>
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Sent At</p>
            <span className="text-sm text-gray-700 dark:text-gray-300">
              {item.sentAt ? formatSentAt(item.sentAt) : <span className="text-gray-400">—</span>}
            </span>
          </div>
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Date</p>
            <span className="text-sm text-gray-700 dark:text-gray-300">{item.date}</span>
          </div>
        </div>
        <div className="mx-6 border-t border-gray-100 dark:border-gray-800" />
        <div className="px-6 py-4">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Description</p>
          <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{item.text}</p>
        </div>
        <div className="px-6 pb-6">
          <button onClick={onClose} className="w-full py-2.5 text-sm font-medium rounded-xl border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Close</button>
        </div>
      </div>
      <style>{ANIM}</style>
    </div>,
    document.body
  );
}

// ── Confirm Remove Modal ──────────────────────────────────────────────────────

export function ConfirmRemoveModal({ label, onConfirm, onCancel }: { label: string; onConfirm: () => void; onCancel: () => void }) {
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
      <style>{ANIM}</style>
    </div>,
    document.body
  );
}

// ── Edit Activity Modal ───────────────────────────────────────────────────────

export function EditActivityModal({ item, onSave, onClose }: {
  item: Interaction;
  onSave: (updated: Interaction) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState({ type: item.type, date: item.date, text: item.text });
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onClose]);

  const inputCls = "w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition";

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
          {[
            { label: "Type", key: "type" as const },
            { label: "Date", key: "date" as const },
          ].map(({ label, key }) => (
            <div key={key}>
              <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">{label}</label>
              <input
                value={form[key]}
                onChange={(e) => setForm((f) => ({ ...f, [key]: sanitizeText(e.target.value) }))}
                onBlur={(e) => setForm((f) => ({ ...f, [key]: e.target.value.trim() }))}
                className={inputCls}
              />
            </div>
          ))}
          <div>
            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Description</label>
            <textarea
              value={form.text}
              onChange={(e) => setForm((f) => ({ ...f, text: sanitizeText(e.target.value) }))}
              onBlur={(e) => setForm((f) => ({ ...f, text: e.target.value.trim() }))}
              rows={3}
              className={`${inputCls} resize-none`}
            />
          </div>
        </div>
        <div className="flex gap-3 px-6 pb-6">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">Cancel</button>
          <button onClick={() => { onSave({ ...form, type: form.type.trim(), date: form.date.trim(), text: form.text.trim() }); onClose(); }} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 transition-colors inline-flex items-center justify-center gap-2">
            <i className="ti ti-device-floppy" style={{ fontSize: 14 }} />Save changes
          </button>
        </div>
      </div>
      <style>{ANIM}</style>
    </div>,
    document.body
  );
}

// ── Edit Order Modal ──────────────────────────────────────────────────────────

export function EditOrderModal({ order, onSave, onClose }: {
  order: Order; onSave: (updated: Order) => void; onClose: () => void;
}) {
  const [form, setForm] = useState({ product: order.product, date: order.date, amount: order.amount, status: order.status });
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onClose]);

  const inputCls = "w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition";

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
            <input
              value={form.product}
              onChange={(e) => setForm((f) => ({ ...f, product: sanitizeText(e.target.value) }))}
              onBlur={(e) => setForm((f) => ({ ...f, product: e.target.value.trim() }))}
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[{ label: "Date", key: "date" as const }, { label: "Amount", key: "amount" as const }].map(({ label, key }) => (
              <div key={key}>
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">{label}</label>
                <input
                  value={form[key]}
                  onChange={(e) => setForm((f) => ({ ...f, [key]: sanitizeText(e.target.value) }))}
                  onBlur={(e) => setForm((f) => ({ ...f, [key]: e.target.value.trim() }))}
                  className={inputCls}
                />
              </div>
            ))}
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Status</label>
            <div className="relative">
              <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as Order["status"] }))}
                className={`${inputCls} appearance-none pl-3.5 pr-9 cursor-pointer`}>
                {["delivered", "processing", "refunded", "cancelled"].map((s) => (
                  <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                ))}
              </select>
              <i className="ti ti-chevron-down absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 13 }} />
            </div>
          </div>
        </div>
        <div className="flex gap-3 px-6 pb-6">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">Cancel</button>
          <button
            onClick={() => {
              onSave({
                ...order,
                product: form.product.trim(),
                date: form.date.trim(),
                amount: form.amount.trim(),
                status: form.status,
              });
              onClose();
            }}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 transition-colors inline-flex items-center justify-center gap-2"
          >
            <i className="ti ti-device-floppy" style={{ fontSize: 14 }} />Save changes
          </button>
        </div>
      </div>
      <style>{ANIM}</style>
    </div>,
    document.body
  );
}

// ── Create Contact Modal ──────────────────────────────────────────────────────

export function CreateContactModal({ onClose, onCreate }: {
  onClose:  () => void;
  onCreate: (data: Partial<Customer>) => boolean;
}) {
  const [step,    setStep]    = useState<"form" | "confirm" | "success" | "failed">("form");
  const [form,    setForm]    = useState<{ firstname: string; lastname: string; email: string; phone: string; location: string; type: CustomerType }>
    ({ firstname: "", lastname: "", email: "", phone: "", location: "", type: "active" });
  const [errors,  setErrors]  = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape" && step === "form") onClose(); };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [onClose, step]);

  function validateField(key: string, value: string): string {
    switch (key) {
      case "firstname":
      case "lastname":
        if (!value.trim()) return "This field is required.";
        if (value.trim().length < 2) return "Must be at least 2 characters.";
        if (value.trim().length > 50) return "Must be 50 characters or fewer.";
        if (!/^[a-zA-ZÀ-ÖØ-öø-ÿ' -]+$/.test(value.trim())) return "Only letters, hyphens, and apostrophes allowed.";
        return "";
      case "email":
        if (!value.trim()) return "Email address is required.";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())) return "Enter a valid email address (e.g. name@domain.com).";
        return "";
      case "phone": {
        // value is already digits-only at this point
        if (!value) return "";
        if (value.length < 7)  return "Too short (min 7 digits).";
        if (value.length > 15) return "Too long (max 15 digits).";
        return "";
      }
      case "location":
        if (value.trim().length > 100) return "Location must be 100 characters or fewer.";
        return "";
      default: return "";
    }
  }

  function handleChange(key: keyof typeof form, raw: string) {
    // Sanitize on every keystroke
    let value = raw;
    if (key === "phone")     value = sanitizePhone(raw);
    if (key === "firstname" || key === "lastname") value = sanitizeName(raw);
    if (key === "location")  value = sanitizeText(raw);
    // email: allow free typing, sanitize on blur

    setForm((f) => ({ ...f, [key]: value }));
    if (touched[key]) setErrors((e) => ({ ...e, [key]: validateField(key, value) }));
  }

  function handleBlur(key: keyof typeof form) {
    let value = form[key] as string;
    // Final trim / sanitize on blur
    if (key === "email")    value = value.trim().toLowerCase();
    if (key === "location") value = value.trim();
    if (key === "firstname" || key === "lastname") value = value.trim();

    setForm((f) => ({ ...f, [key]: value }));
    setTouched((t) => ({ ...t, [key]: true }));
    setErrors((e) => ({ ...e, [key]: validateField(key, value) }));
  }

  function validateAll(): boolean {
    const keys = ["firstname", "lastname", "email", "phone", "location"] as const;
    const newErrors:  Record<string, string>  = {};
    const newTouched: Record<string, boolean> = {};
    keys.forEach((k) => {
      newTouched[k] = true;
      const err = validateField(k, form[k]);
      if (err) newErrors[k] = err;
    });
    setTouched(newTouched);
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  function handleConfirm() {
    const ok = onCreate({
      ...form,
      firstname: form.firstname.trim(),
      lastname:  form.lastname.trim(),
      email:     form.email.trim().toLowerCase(),
      location:  form.location.trim(),
      // phone is already digits-only
    });
    setStep(ok ? "success" : "failed");
  }

  const inputCls = (key: string) => {
    const hasError = touched[key] && !!errors[key];
    const isValid  = touched[key] && !errors[key] && !!(form[key as keyof typeof form] as string).trim();
    return `w-full px-3.5 py-2.5 text-sm rounded-xl border transition-colors pr-9 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 ${
      hasError ? "border-red-400 focus:ring-red-400/30"
      : isValid ? "border-green-400 focus:ring-green-400/30"
      : "border-gray-200 dark:border-gray-700 focus:ring-brand-500/30"
    }`;
  };

  const fields: { label: string; key: keyof typeof form; placeholder: string; type?: string; required?: boolean; inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"] }[] = [
    { label: "First name",    key: "firstname", placeholder: "e.g. Maria",             type: "text",  required: true  },
    { label: "Last name",     key: "lastname",  placeholder: "e.g. Santos",            type: "text",  required: true  },
    { label: "Email address", key: "email",     placeholder: "e.g. maria@email.com",   type: "email", required: true  },
    { label: "Phone number",  key: "phone",     placeholder: "e.g. 639171234567",      type: "tel",   required: false, inputMode: "numeric" },
    { label: "Location",      key: "location",  placeholder: "e.g. Makati City",       type: "text",  required: false },
  ];

  const confirmDetails = [
    { label: "Name",     value: `${form.firstname.trim()} ${form.lastname.trim()}` },
    { label: "Email",    value: form.email.trim() },
    { label: "Phone",    value: form.phone || "—" },
    { label: "Location", value: form.location.trim() || "—" },
    { label: "Type",     value: TYPE_LABEL[form.type] },
  ];

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 px-4 py-6 overflow-y-auto"
      onClick={(e) => { if (e.target === e.currentTarget && step === "form") onClose(); }}>
      <style>{`
        @keyframes slideUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
        @keyframes popIn   { from { opacity:0; transform:scale(0.88);      } to { opacity:1; transform:scale(1);      } }
      `}</style>

      {step === "success" && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-sm p-7 shadow-2xl text-center my-auto"
          style={{ animation: "popIn 0.25s cubic-bezier(0.34,1.56,0.64,1) both" }}>
          <div className="w-14 h-14 rounded-full bg-green-50 dark:bg-green-900/20 flex items-center justify-center mx-auto mb-4">
            <i className="ti ti-circle-check text-green-500" style={{ fontSize: 28 }} />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">Contact created!</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">{form.firstname.trim()} {form.lastname.trim()} has been added to your contacts.</p>
          <button onClick={onClose} className="w-full py-2.5 text-sm font-semibold rounded-xl bg-green-500 hover:bg-green-600 text-white transition-colors">Done</button>
        </div>
      )}

      {step === "failed" && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-sm p-7 shadow-2xl text-center my-auto"
          style={{ animation: "popIn 0.25s cubic-bezier(0.34,1.56,0.64,1) both" }}>
          <div className="w-14 h-14 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center mx-auto mb-4">
            <i className="ti ti-circle-x text-red-500" style={{ fontSize: 28 }} />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">Creation failed</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Something went wrong. Please try again.</p>
          <div className="flex gap-3">
            <button onClick={onClose} className="flex-1 py-2.5 text-sm font-medium rounded-xl border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Dismiss</button>
            <button onClick={() => setStep("confirm")} className="flex-1 py-2.5 text-sm font-semibold rounded-xl bg-red-500 hover:bg-red-600 text-white transition-colors inline-flex items-center justify-center gap-1.5">
              <i className="ti ti-refresh" style={{ fontSize: 14 }} />Try again
            </button>
          </div>
        </div>
      )}

      {step === "confirm" && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-sm shadow-2xl overflow-hidden my-auto"
          style={{ animation: "popIn 0.22s cubic-bezier(0.34,1.56,0.64,1) both" }}>
          <div className="px-6 pt-6 pb-5 flex flex-col gap-3">
            <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center">
              <i className="ti ti-user-plus text-blue-500" style={{ fontSize: 22 }} />
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-0.5">Confirm new contact</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">Please review the details before saving.</p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-800/60 rounded-xl px-4 py-3 flex flex-col gap-2 mt-1">
              {confirmDetails.map((d) => (
                <div key={d.label} className="flex items-start justify-between gap-4">
                  <span className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide flex-shrink-0">{d.label}</span>
                  <span className="text-xs font-medium text-gray-700 dark:text-gray-300 text-right break-all">{d.value || "—"}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex gap-3 px-6 pb-6">
            <button onClick={() => setStep("form")} className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">Go back</button>
            <button onClick={handleConfirm} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 transition-colors inline-flex items-center justify-center gap-2">
              <i className="ti ti-user-plus" style={{ fontSize: 15 }} />Create contact
            </button>
          </div>
        </div>
      )}

      {step === "form" && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-lg shadow-2xl overflow-hidden my-auto background-blur-110"
          style={{ animation: "slideUp 0.2s ease both" }}>
          <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
            <div>
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">Create a contact</h3>
              <p className="text-xs text-gray-400 mt-0.5">Fields marked <span className="text-red-500 font-bold">*</span> are required.</p>
            </div>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
              <i className="ti ti-x" style={{ fontSize: 16 }} />
            </button>
          </div>
          <div className="px-6 py-5 flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {fields.slice(0, 2).map(({ label, key, placeholder, type, required, inputMode }) => (
                <div key={key}>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">
                    {label}{required && <span className="text-red-500 ml-0.5">*</span>}
                  </label>
                  <div className="relative">
                    <input
                      type={type}
                      inputMode={inputMode}
                      value={form[key] as string}
                      placeholder={placeholder}
                      onChange={(e) => handleChange(key, e.target.value)}
                      onBlur={() => handleBlur(key)}
                      className={inputCls(key)}
                    />
                    {touched[key] && (
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                        {errors[key]
                          ? <i className="ti ti-alert-circle text-red-400"   style={{ fontSize: 15 }} />
                          : (form[key] as string).trim()
                          ? <i className="ti ti-circle-check text-green-400" style={{ fontSize: 15 }} />
                          : null}
                      </div>
                    )}
                  </div>
                  {touched[key] && errors[key] && (
                    <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                      <i className="ti ti-info-circle" style={{ fontSize: 11 }} />{errors[key]}
                    </p>
                  )}
                </div>
              ))}
            </div>
            {fields.slice(2).map(({ label, key, placeholder, type, required, inputMode }) => (
              <div key={key}>
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">
                  {label}{required && <span className="text-red-500 ml-0.5">*</span>}
                </label>
                <div className="relative">
                  <input
                    type={type}
                    inputMode={inputMode}
                    value={form[key] as string}
                    placeholder={placeholder}
                    onChange={(e) => handleChange(key, e.target.value)}
                    onBlur={() => handleBlur(key)}
                    className={inputCls(key)}
                  />
                  {touched[key] && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                      {errors[key]
                        ? <i className="ti ti-alert-circle text-red-400"   style={{ fontSize: 15 }} />
                        : (form[key] as string).trim()
                        ? <i className="ti ti-circle-check text-green-400" style={{ fontSize: 15 }} />
                        : null}
                    </div>
                  )}
                </div>
                {touched[key] && errors[key] && (
                  <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                    <i className="ti ti-info-circle" style={{ fontSize: 11 }} />{errors[key]}
                  </p>
                )}
              </div>
            ))}
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Customer type</label>
              <div className="relative">
                <select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as CustomerType }))}
                  className="w-full appearance-none pl-3.5 pr-9 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/30 cursor-pointer">
                  {(["vip", "active", "inactive", "lead", "institutional"] as CustomerType[]).map((t) => (
                    <option key={t} value={t}>{TYPE_LABEL[t]}</option>
                  ))}
                </select>
                <i className="ti ti-chevron-down absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 13 }} />
              </div>
            </div>
          </div>
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30">
            <button onClick={onClose} className="px-5 py-2.5 text-sm font-medium rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">Cancel</button>
            <button onClick={() => { if (validateAll()) setStep("confirm"); }}
              className="px-5 py-2.5 text-sm font-medium rounded-xl bg-brand-600 hover:bg-brand-700 text-white transition-colors inline-flex items-center gap-2">
              <i className="ti ti-user-plus" style={{ fontSize: 15 }} />Create contact
            </button>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}