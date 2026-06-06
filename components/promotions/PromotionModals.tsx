"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import type { StorePromotion, StorePromotionStatus, PromotionType, CreateStorePromotionPayload } from "@/components/promotions/types";

// ── Shared animation style ────────────────────────────────────────────────────

const ANIM = `@keyframes scaleIn { from { opacity:0; transform:scale(0.95); } to { opacity:1; transform:scale(1); } }
              @keyframes slideUp  { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
              @keyframes popIn    { from { opacity:0; transform:scale(0.88); }      to { opacity:1; transform:scale(1); }      }`;

// ── Helpers ───────────────────────────────────────────────────────────────────

function sanitizeText(value: string): string {
  return value.replace(/\s{2,}/g, " ").trimStart();
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  } catch { return iso; }
}

// ── Config ────────────────────────────────────────────────────────────────────

const STATUS_STYLE: Record<StorePromotionStatus, { bg: string; color: string; label: string; icon: string }> = {
  draft:        { bg: "#F1F0FF", color: "#5B51D8", label: "Draft",        icon: "ti-pencil"        },
  active:       { bg: "#EAF3DE", color: "#3B6D11", label: "Active",       icon: "ti-circle-check"  },
  accomplished: { bg: "#E6F1FB", color: "#0C447C", label: "Accomplished", icon: "ti-trophy"        },
  cancelled:    { bg: "#FCEBEB", color: "#791F1F", label: "Cancelled",    icon: "ti-circle-x"      },
};

const PROMOTION_TYPE_STYLE: Record<PromotionType, { label: string; icon: string; bg: string; color: string }> = {
  discount:        { label: "Discount",        icon: "ti-percentage",   bg: "#FAEEDA", color: "#633806" },
  voucher:         { label: "Voucher",         icon: "ti-ticket",       bg: "#EEEDFE", color: "#3C3489" },
  free_shipping:   { label: "Free Shipping",   icon: "ti-truck",        bg: "#E1F5EE", color: "#085041" },
  buy_one_get_one: { label: "Buy 1 Get 1",     icon: "ti-shopping-bag", bg: "#E6F1FB", color: "#0C447C" },
  cashback:        { label: "Cashback",        icon: "ti-coin",         bg: "#EAF3DE", color: "#3B6D11" },
};

// ── Promotion Detail Modal ────────────────────────────────────────────────────

export function StorePromotionDetailModal({ promotion, onClose }: { promotion: StorePromotion; onClose: () => void }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onClose]);

  const st = STATUS_STYLE[promotion.status];
  const pt = PROMOTION_TYPE_STYLE[promotion.promotionType];

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 px-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-md shadow-2xl overflow-hidden"
        style={{ animation: "slideUp 0.2s ease both" }}>
        {/* Header */}
        <div className="flex items-start justify-between px-6 pt-6 pb-4">
          <div className="flex items-center gap-3 flex-1 pr-4">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: pt.bg }}>
              <i className={`ti ${pt.icon}`} style={{ fontSize: 18, color: pt.color }} />
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-900 dark:text-white leading-snug">{promotion.title}</h3>
              <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: pt.color }}>{pt.label}</span>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex-shrink-0">
            <i className="ti ti-x" style={{ fontSize: 16 }} />
          </button>
        </div>

        <div className="mx-6 border-t border-gray-100 dark:border-gray-800" />

        <div className="px-6 py-4 flex flex-col gap-4">
          {/* Status */}
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Status</p>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold" style={{ background: st.bg, color: st.color }}>
              <i className={`ti ${st.icon}`} style={{ fontSize: 11 }} />{st.label}
            </span>
          </div>

          {promotion.description && (
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Description</p>
              <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{promotion.description}</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            {promotion.discountValue !== undefined && (
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Discount</p>
                <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">{promotion.discountValue}%</p>
              </div>
            )}
            {promotion.voucherCode && (
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Voucher Code</p>
                <p className="text-sm font-mono font-bold text-brand-600 dark:text-brand-400">{promotion.voucherCode}</p>
              </div>
            )}
            {promotion.startDate && (
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Start Date</p>
                <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{formatDate(promotion.startDate)}</p>
              </div>
            )}
            {promotion.endDate && (
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">End Date</p>
                <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{formatDate(promotion.endDate)}</p>
              </div>
            )}
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Created By</p>
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{promotion.createdBy}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Created At</p>
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{formatDate(promotion.createdAt)}</p>
            </div>
            {promotion.cancelledAt && (
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Cancelled At</p>
                <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{formatDate(promotion.cancelledAt)}</p>
              </div>
            )}
            {promotion.accomplishedAt && (
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Accomplished At</p>
                <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{formatDate(promotion.accomplishedAt)}</p>
              </div>
            )}
          </div>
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

// ── Delete Promotion Modal ────────────────────────────────────────────────────

export function DeleteStorePromotionModal({ name, onConfirm, onCancel }: { name: string; onConfirm: () => void; onCancel: () => void }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onCancel]);

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 px-4"
      onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-sm p-7 shadow-2xl"
        style={{ animation: "scaleIn 0.18s ease both" }}>
        <div className="w-12 h-12 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center mb-5">
          <i className="ti ti-trash text-red-500" style={{ fontSize: 22 }} />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Delete Promotion</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-7">
          <strong className="text-gray-900 dark:text-gray-100">{name}</strong> will be permanently deleted and cannot be recovered.
        </p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-3 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
          <button onClick={onConfirm} className="flex-1 py-3 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-medium transition-colors">Delete</button>
        </div>
      </div>
      <style>{ANIM}</style>
    </div>,
    document.body
  );
}

// ── Create Promotion Modal ────────────────────────────────────────────────────

const ALL_PROMOTION_TYPES: PromotionType[] = ["discount", "voucher", "free_shipping", "buy_one_get_one", "cashback"];

export function CreateStorePromotionModal({ onClose, onCreate }: {
  onClose: () => void;
  onCreate: (payload: CreateStorePromotionPayload) => boolean;
}) {
  const [step, setStep] = useState<"form" | "confirm" | "success" | "failed">("form");
  const [form, setForm] = useState<CreateStorePromotionPayload>({
    title: "", description: "", promotionType: "discount",
    discountValue: undefined, voucherCode: "",
    startDate: "", endDate: "", status: "draft",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape" && step === "form") onClose(); };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [onClose, step]);

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!form.title.trim()) e.title = "Title is required.";
    if (form.promotionType === "discount" && (form.discountValue === undefined || form.discountValue <= 0 || form.discountValue > 100))
      e.discountValue = "Enter a valid discount (1–100%).";
    if (form.promotionType === "voucher" && !form.voucherCode?.trim())
      e.voucherCode = "Voucher code is required.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleConfirm() {
    const ok = onCreate({
      ...form,
      title: form.title.trim(),
      description: form.description?.trim() || undefined,
      voucherCode: form.voucherCode?.trim() || undefined,
      startDate: form.startDate || undefined,
      endDate: form.endDate || undefined,
    });
    setStep(ok ? "success" : "failed");
  }

  const inputCls = "w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition";

  const selectedPt = PROMOTION_TYPE_STYLE[form.promotionType];

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 px-4 py-6 overflow-y-auto"
      onClick={(e) => { if (e.target === e.currentTarget && step === "form") onClose(); }}>
      <style>{ANIM}</style>

      {step === "success" && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-sm p-7 shadow-2xl text-center my-auto"
          style={{ animation: "popIn 0.25s cubic-bezier(0.34,1.56,0.64,1) both" }}>
          <div className="w-14 h-14 rounded-full bg-green-50 dark:bg-green-900/20 flex items-center justify-center mx-auto mb-4">
            <i className="ti ti-circle-check text-green-500" style={{ fontSize: 28 }} />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">Promotion created!</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">{form.title.trim()} has been added.</p>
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
            <button onClick={() => setStep("form")} className="flex-1 py-2.5 text-sm font-semibold rounded-xl bg-red-500 hover:bg-red-600 text-white transition-colors inline-flex items-center justify-center gap-1.5">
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
              <i className="ti ti-tag text-blue-500" style={{ fontSize: 22 }} />
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-0.5">Confirm promotion</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">Review the details before saving.</p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-800/60 rounded-xl px-4 py-3 flex flex-col gap-2 mt-1">
              {[
                { label: "Title",   value: form.title.trim() },
                { label: "Type",    value: selectedPt.label },
                { label: "Status",  value: form.status === "draft" ? "Draft" : "Active" },
                ...(form.discountValue !== undefined ? [{ label: "Discount", value: `${form.discountValue}%` }] : []),
                ...(form.voucherCode   ? [{ label: "Voucher",  value: form.voucherCode }] : []),
                ...(form.startDate     ? [{ label: "Start",    value: formatDate(form.startDate) }] : []),
                ...(form.endDate       ? [{ label: "End",      value: formatDate(form.endDate) }] : []),
              ].map((d) => (
                <div key={d.label} className="flex items-start justify-between gap-4">
                  <span className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide flex-shrink-0">{d.label}</span>
                  <span className="text-xs font-medium text-gray-700 dark:text-gray-300 text-right break-all">{d.value}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex gap-3 px-6 pb-6">
            <button onClick={() => setStep("form")} className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">Go back</button>
            <button onClick={handleConfirm} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 transition-colors inline-flex items-center justify-center gap-2">
              <i className="ti ti-tag" style={{ fontSize: 15 }} />Create
            </button>
          </div>
        </div>
      )}

      {step === "form" && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-lg shadow-2xl overflow-hidden my-auto"
          style={{ animation: "slideUp 0.2s ease both" }}>
          <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
            <div>
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">Create Promotion</h3>
              <p className="text-xs text-gray-400 mt-0.5">Fields marked <span className="text-red-500 font-bold">*</span> are required.</p>
            </div>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
              <i className="ti ti-x" style={{ fontSize: 16 }} />
            </button>
          </div>

          <div className="px-6 py-5 flex flex-col gap-4">
            {/* Title */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Title <span className="text-red-500">*</span></label>
              <input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: sanitizeText(e.target.value) }))}
                onBlur={(e) => setForm((f) => ({ ...f, title: e.target.value.trim() }))}
                className={inputCls} placeholder="e.g. Summer Sale 20%" />
              {errors.title && <p className="text-xs text-red-500 mt-1">{errors.title}</p>}
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Description</label>
              <textarea value={form.description ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, description: sanitizeText(e.target.value) }))}
                onBlur={(e) => setForm((f) => ({ ...f, description: e.target.value.trim() }))}
                rows={2} className={`${inputCls} resize-none`} placeholder="Optional description" />
            </div>

            {/* Type selector */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">Promotion Type <span className="text-red-500">*</span></label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {ALL_PROMOTION_TYPES.map((t) => {
                  const cfg = PROMOTION_TYPE_STYLE[t];
                  const active = form.promotionType === t;
                  return (
                    <button key={t} type="button" onClick={() => setForm((f) => ({ ...f, promotionType: t, discountValue: undefined, voucherCode: "" }))}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-medium transition-colors ${
                        active
                          ? "border-brand-500 bg-brand-50 dark:bg-brand-900/20 text-brand-700 dark:text-brand-300"
                          : "border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300"
                      }`}>
                      <i className={`ti ${cfg.icon}`} style={{ fontSize: 14, color: active ? undefined : cfg.color }} />
                      {cfg.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Conditional fields */}
            {form.promotionType === "discount" && (
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Discount Value (%) <span className="text-red-500">*</span></label>
                <input type="number" min={1} max={100} value={form.discountValue ?? ""}
                  onChange={(e) => setForm((f) => ({ ...f, discountValue: Number(e.target.value) }))}
                  className={inputCls} placeholder="e.g. 20" />
                {errors.discountValue && <p className="text-xs text-red-500 mt-1">{errors.discountValue}</p>}
              </div>
            )}
            {form.promotionType === "voucher" && (
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Voucher Code <span className="text-red-500">*</span></label>
                <input value={form.voucherCode ?? ""}
                  onChange={(e) => setForm((f) => ({ ...f, voucherCode: e.target.value.toUpperCase().replace(/\s/g, "") }))}
                  className={inputCls} placeholder="e.g. SUMMER25" />
                {errors.voucherCode && <p className="text-xs text-red-500 mt-1">{errors.voucherCode}</p>}
              </div>
            )}

            {/* Dates */}
            <div className="grid grid-cols-2 gap-4">
              {[{ label: "Start Date", key: "startDate" as const }, { label: "End Date", key: "endDate" as const }].map(({ label, key }) => (
                <div key={key}>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">{label}</label>
                  <input type="date" value={form[key] ?? ""}
                    onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                    className={inputCls} />
                </div>
              ))}
            </div>

            {/* Status toggle */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">Initial Status</label>
              <div className="flex gap-2">
                {(["draft", "active"] as const).map((s) => (
                  <button key={s} type="button" onClick={() => setForm((f) => ({ ...f, status: s }))}
                    className={`flex-1 py-2 text-sm font-medium rounded-xl border transition-colors ${
                      form.status === s
                        ? "border-brand-500 bg-brand-50 dark:bg-brand-900/20 text-brand-700 dark:text-brand-300"
                        : "border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300"
                    }`}>
                    {s === "draft" ? "Draft" : "Active"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30">
            <button onClick={onClose} className="px-5 py-2.5 text-sm font-medium rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">Cancel</button>
            <button onClick={() => { if (validate()) setStep("confirm"); }}
              className="px-5 py-2.5 text-sm font-medium rounded-xl bg-brand-600 hover:bg-brand-700 text-white transition-colors inline-flex items-center gap-2">
              <i className="ti ti-tag" style={{ fontSize: 15 }} />Create promotion
            </button>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}

// ── Edit Promotion Modal ──────────────────────────────────────────────────────

export function EditStorePromotionModal({ promotion, onSave, onClose }: {
  promotion: StorePromotion;
  onSave: (updated: StorePromotion) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState({
    title:         promotion.title,
    description:   promotion.description ?? "",
    discountValue: promotion.discountValue ?? ("" as number | ""),
    voucherCode:   promotion.voucherCode ?? "",
    startDate:     promotion.startDate ?? "",
    endDate:       promotion.endDate ?? "",
    status:        promotion.status,
  });

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onClose]);

  const inputCls = "w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition";

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 px-4 py-6 overflow-y-auto"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-md shadow-2xl overflow-hidden my-auto"
        style={{ animation: "slideUp 0.2s ease both" }}>
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
          <h3 className="text-base font-semibold text-gray-900 dark:text-white">Edit Promotion</h3>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <i className="ti ti-x" style={{ fontSize: 16 }} />
          </button>
        </div>

        <div className="px-6 py-5 flex flex-col gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Title <span className="text-red-500">*</span></label>
            <input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: sanitizeText(e.target.value) }))}
              onBlur={(e) => setForm((f) => ({ ...f, title: e.target.value.trim() }))} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Description</label>
            <textarea value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: sanitizeText(e.target.value) }))}
              onBlur={(e) => setForm((f) => ({ ...f, description: e.target.value.trim() }))}
              rows={2} className={`${inputCls} resize-none`} />
          </div>

          {promotion.promotionType === "discount" && (
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Discount Value (%)</label>
              <input type="number" min={1} max={100} value={form.discountValue}
                onChange={(e) => setForm((f) => ({ ...f, discountValue: Number(e.target.value) }))}
                className={inputCls} />
            </div>
          )}

          {promotion.promotionType === "voucher" && (
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Voucher Code</label>
              <input value={form.voucherCode}
                onChange={(e) => setForm((f) => ({ ...f, voucherCode: e.target.value.toUpperCase().replace(/\s/g, "") }))}
                className={inputCls} />
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            {[{ label: "Start Date", key: "startDate" as const }, { label: "End Date", key: "endDate" as const }].map(({ label, key }) => (
              <div key={key}>
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">{label}</label>
                <input type="date" value={form[key]}
                  onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} className={inputCls} />
              </div>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Status</label>
            <div className="relative">
              <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as StorePromotionStatus }))}
                className={`${inputCls} appearance-none pr-9 cursor-pointer`}>
                {(["draft", "active", "accomplished", "cancelled"] as StorePromotionStatus[]).map((s) => (
                  <option key={s} value={s}>{STATUS_STYLE[s].label}</option>
                ))}
              </select>
              <i className="ti ti-chevron-down absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 13 }} />
            </div>
          </div>
        </div>

        <div className="flex gap-3 px-6 pb-6">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">Cancel</button>
          <button
            disabled={!form.title.trim()}
            onClick={() => {
              onSave({
                ...promotion,
                title:         form.title.trim(),
                description:   form.description.trim() || undefined,
                discountValue: form.discountValue !== "" ? Number(form.discountValue) : undefined,
                voucherCode:   form.voucherCode || undefined,
                startDate:     form.startDate || undefined,
                endDate:       form.endDate || undefined,
                status:        form.status,
              });
              onClose();
            }}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-2">
            <i className="ti ti-device-floppy" style={{ fontSize: 14 }} />Save changes
          </button>
        </div>
      </div>
      <style>{ANIM}</style>
    </div>,
    document.body
  );
}