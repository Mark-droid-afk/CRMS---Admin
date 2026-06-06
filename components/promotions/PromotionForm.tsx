"use client";

import React, { useState } from "react";
import type { CreateStorePromotionPayload, PromotionType } from "@/components/promotions/types";

// ─── Helpers ──────────────────────────────────────────────────────────────────
const TODAY = new Date().toISOString().split("T")[0];

const PROMOTION_TYPE_CONFIG: Record<PromotionType, { label: string; icon: string; color: string }> = {
  Discount:     { label: "Discount",      icon: "ti-percent",       color: "#2563eb" },
  Voucher:      { label: "Voucher",       icon: "ti-ticket",        color: "#10b981" },
  FreeShipping: { label: "Free Shipping", icon: "ti-truck",         color: "#8b5cf6" },
  BuyOneGetOne: { label: "Buy 1 Get 1",   icon: "ti-shopping-cart", color: "#f59e0b" },
  Cashback:     { label: "Cashback",      icon: "ti-wallet",        color: "#14b8a6" },
};

function formatDisplayDate(str: string) {
  if (!str) return "";
  const [y, m, d] = str.split("-");
  return `${m}/${d}/${y}`;
}

function FieldLabel({ children, optional }: { children: React.ReactNode; optional?: boolean }) {
  return (
    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-400 uppercase tracking-widest mb-1.5">
      {children}
      {optional && (
        <span className="text-[10px] font-medium text-gray-400 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded-full normal-case tracking-normal">
          Optional
        </span>
      )}
    </label>
  );
}

function Req() {
  return <span className="text-red-400 ml-0.5">*</span>;
}

function ErrorMsg({ msg }: { msg: string }) {
  if (!msg) return null;
  return (
    <p className="flex items-center gap-1 text-xs text-red-500 mt-1">
      <i className="ti ti-alert-circle" style={{ fontSize: 11 }} />
      {msg}
    </p>
  );
}

const PROMOTION_TYPES: PromotionType[] = [
  "Discount", "Voucher", "FreeShipping", "BuyOneGetOne", "Cashback",
];

const inputBase =
  "w-full px-3.5 py-2.5 rounded-xl border text-sm bg-white dark:bg-gray-800 text-gray-800 dark:text-white outline-none transition-colors";

function inputCls(err?: boolean) {
  return `${inputBase} ${
    err
      ? "border-red-400 focus:border-red-400 focus:ring-2 focus:ring-red-400/20"
      : "border-gray-200 dark:border-gray-700 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20"
  }`;
}

// ─── Props ────────────────────────────────────────────────────────────────────
interface PromotionFormProps {
  initialData?: Partial<CreateStorePromotionPayload>;
  onSuccess: (payload: CreateStorePromotionPayload) => void;
  onCancel: () => void;
  mode?: "create" | "edit";
}

export function PromotionForm({ initialData, onSuccess, onCancel, mode = "create" }: PromotionFormProps) {
  const [title,          setTitle]          = useState(initialData?.title ?? "");
  const [description,    setDescription]    = useState(initialData?.description ?? "");
  const [promoType,      setPromoType]      = useState<PromotionType>(initialData?.promotionType ?? "Discount");
  const [discountValue,  setDiscountValue]  = useState(String(initialData?.discountValue ?? ""));
  const [voucherCode,    setVoucherCode]    = useState(initialData?.voucherCode ?? "");
  const [startDate,      setStartDate]      = useState(initialData?.startDate ?? "");
  const [endDate,        setEndDate]        = useState(initialData?.endDate ?? "");

  const [errors,   setErrors]   = useState<Record<string, string>>({});
  const [touched,  setTouched]  = useState<Record<string, boolean>>({});

  function touch(f: string) { setTouched(p => ({ ...p, [f]: true })); }

  function validate(): Record<string, string> {
    const e: Record<string, string> = {};
    if (!title.trim()) e.title = "Title is required.";
    else if (title.trim().length < 3) e.title = "Title must be at least 3 characters.";
    else if (title.trim().length > 100) e.title = "Title cannot exceed 100 characters.";

    if (promoType === "Discount" || promoType === "Cashback") {
      const v = Number(discountValue);
      if (!discountValue) e.discountValue = "Value is required.";
      else if (isNaN(v) || v <= 0 || v > 100) e.discountValue = "Enter a percentage between 1–100.";
    }
    if (promoType === "Voucher" && !voucherCode.trim()) {
      e.voucherCode = "Voucher code is required.";
    }
    if (startDate && endDate && endDate < startDate) {
      e.endDate = "End date must be after start date.";
    }
    return e;
  }

  const titleErr    = touched.title          ? errors.title          : "";
  const discountErr = touched.discountValue  ? errors.discountValue  : "";
  const voucherErr  = touched.voucherCode    ? errors.voucherCode    : "";
  const endDateErr  = touched.endDate        ? errors.endDate        : "";

  function handleSave(asDraft: boolean) {
    setTouched({ title: true, discountValue: true, voucherCode: true, endDate: true });
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;

    const payload: CreateStorePromotionPayload = {
      title: title.trim(),
      description: description.trim() || undefined,
      promotionType: promoType,
      discountValue: (promoType === "Discount" || promoType === "Cashback") ? Number(discountValue) : undefined,
      voucherCode: promoType === "Voucher" ? voucherCode.trim() : undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      status: asDraft ? "draft" : "active",
    };
    onSuccess(payload);
  }

  return (
    <div className="flex flex-col gap-5">

      {/* Title */}
      <div>
        <FieldLabel>Promotion Title <Req /></FieldLabel>
        <input
          type="text"
          value={title}
          onChange={e => { setTitle(e.target.value); touch("title"); setErrors(p => ({ ...p, title: "" })); }}
          onBlur={() => { touch("title"); setErrors(p => ({ ...p, title: validate().title ?? "" })); }}
          placeholder="e.g. Summer Flash Sale"
          className={inputCls(!!titleErr)}
          maxLength={110}
        />
        <ErrorMsg msg={titleErr ?? ""} />
      </div>

      {/* Description */}
      <div>
        <FieldLabel optional>Description</FieldLabel>
        <textarea
          rows={3}
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder="Briefly describe this promotion..."
          className={`${inputCls()} resize-y`}
          maxLength={500}
        />
      </div>

      {/* Promotion Type */}
      <div>
        <FieldLabel>Promotion Type <Req /></FieldLabel>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {PROMOTION_TYPES.map(pt => {
            const cfg = PROMOTION_TYPE_CONFIG[pt];
            const active = promoType === pt;
            return (
              <button
                key={pt}
                type="button"
                onClick={() => setPromoType(pt)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-sm font-medium transition-all ${
                  active
                    ? "border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500"
                    : "border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600"
                }`}
              >
                <i className={`ti ${cfg.icon}`} style={{ fontSize: 15, color: active ? cfg.color : undefined }} />
                {cfg.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Discount Value — only for discount / cashback */}
      {(promoType === "Discount" || promoType === "Cashback") && (
        <div>
          <FieldLabel>{promoType === "Discount" ? "Discount Percentage" : "Cashback Percentage"} <Req /></FieldLabel>
          <div className="relative">
            <input
              type="number"
              min={1}
              max={100}
              value={discountValue}
              onChange={e => { setDiscountValue(e.target.value); touch("discountValue"); }}
              onBlur={() => { touch("discountValue"); setErrors(p => ({ ...p, discountValue: validate().discountValue ?? "" })); }}
              placeholder="e.g. 20"
              className={`${inputCls(!!discountErr)} pr-10`}
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-400 font-medium pointer-events-none">%</span>
          </div>
          <ErrorMsg msg={discountErr ?? ""} />
        </div>
      )}

      {/* Voucher Code — only for voucher */}
      {promoType === "Voucher" && (
        <div>
          <FieldLabel>Voucher Code <Req /></FieldLabel>
          <input
            type="text"
            value={voucherCode}
            onChange={e => { setVoucherCode(e.target.value.toUpperCase()); touch("voucherCode"); }}
            onBlur={() => { touch("voucherCode"); setErrors(p => ({ ...p, voucherCode: validate().voucherCode ?? "" })); }}
            placeholder="e.g. SAVE200"
            className={inputCls(!!voucherErr)}
            maxLength={30}
            style={{ fontFamily: "monospace", letterSpacing: "0.05em" }}
          />
          <ErrorMsg msg={voucherErr ?? ""} />
        </div>
      )}

      {/* Date Range */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <FieldLabel optional>Start Date</FieldLabel>
          <input
            type="date"
            value={startDate}
            min={TODAY}
            onChange={e => setStartDate(e.target.value)}
            className={inputCls()}
          />
        </div>
        <div>
          <FieldLabel optional>End Date</FieldLabel>
          <input
            type="date"
            value={endDate}
            min={startDate || TODAY}
            onChange={e => { setEndDate(e.target.value); touch("endDate"); setErrors(p => ({ ...p, endDate: "" })); }}
            onBlur={() => { touch("endDate"); setErrors(p => ({ ...p, endDate: validate().endDate ?? "" })); }}
            className={inputCls(!!endDateErr)}
          />
          <ErrorMsg msg={endDateErr ?? ""} />
        </div>
      </div>

      {/* Required note */}
      <p className="text-xs text-gray-400 -mt-1">
        Fields marked <span className="text-red-400 font-semibold">*</span> are required.
      </p>

      {/* Actions */}
      <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-gray-100 dark:border-gray-800">
        <button
          type="button"
          onClick={onCancel}
          className="w-full sm:w-auto px-4 py-2.5 text-sm font-medium rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
        >
          Cancel
        </button>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => handleSave(true)}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            <i className="ti ti-file-text" style={{ fontSize: 14 }} />
            Save Draft
          </button>
          <button
            type="button"
            onClick={() => handleSave(false)}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold rounded-xl bg-blue-500 hover:bg-blue-600 text-white transition-colors"
          >
            <i className="ti ti-check" style={{ fontSize: 14 }} />
            {mode === "edit" ? "Update Promotion" : "Create Promotion"}
          </button>
        </div>
      </div>
    </div>
  );
}