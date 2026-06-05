"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import type { Customer, CustomerType, ConcernStatus } from "@/components/types";
import { ALL_CUSTOMERS, AVATAR_STYLES } from "@/components/data";
import { CustomerDetail } from "@/components/CustomerDetail";
import { CustomerTableSkeleton, CustomerDetailSkeleton } from "@/components/LoadingScreen";

// ── Types ─────────────────────────────────────────────────────────────────────

interface ViewCustomersProps {
  onNavigateToSupport?: (customerId: number) => void;
}

type MainTab    = "all" | "group" | "individual" | "leads";
type ToastType  = "success" | "error";
type ModalStep  = "form" | "confirm" | "success" | "failed";
type ImportStep = "upload" | "confirm" | "success" | "failed";

type FormData = {
  firstname: string;
  lastname:  string;
  email:     string;
  phone:     string;
  location:  string;
  type:      CustomerType;
};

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

const ITEMS_PER_PAGE    = 10;
const PAGE_SIZE_OPTIONS = [10, 20, 50];
const CUSTOMER_TYPES: CustomerType[] = ["vip", "active", "inactive", "lead", "institutional"];

const MAIN_TABS: { key: MainTab; label: string; group: "contacts" | "leads" }[] = [
  { key: "all",        label: "All contacts",   group: "contacts" },
  { key: "leads",      label: "All leads",      group: "leads"    },
];

const FORMAT_COLS = ["firstname", "lastname", "email", "phone", "location", "type"];

const MAX_FILE_BYTES = 10 * 1024 * 1024;

// ── Validation ────────────────────────────────────────────────────────────────

function validateField(key: string, value: string): string {
  switch (key) {
    case "firstname":
    case "lastname":
      if (!value.trim()) return "This field is required.";
      if (value.trim().length < 2) return "Must be at least 2 characters.";
      if (value.trim().length > 50) return "Must be 50 characters or fewer.";
      if (/\s{2,}/.test(value)) return "No consecutive spaces allowed.";
      if (!/^[a-zA-ZÀ-ÖØ-öø-ÿ' -]+$/.test(value.trim())) return "Only letters, hyphens, and apostrophes allowed.";
      return "";
    case "email":
      if (!value.trim()) return "Email address is required.";
      if (value.trim().length > 100) return "Email must be 100 characters or fewer.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())) return "Enter a valid email address (e.g. name@domain.com).";
      return "";
    case "phone": {
      if (!value.trim()) return "";
      const digits = value.replace(/[\s\-+()\[\]]/g, "");
      if (!/^\d+$/.test(digits)) return "Phone number must contain digits only.";
      if (digits.length < 7)  return "Phone number is too short (min 7 digits).";
      if (digits.length > 15) return "Phone number is too long (max 15 digits).";
      return "";
    }
    case "location":
      if (!value.trim()) return "";
      if (value.trim().length > 100) return "Location must be 100 characters or fewer.";
      if (/\s{2,}/.test(value)) return "No consecutive spaces allowed.";
      return "";
    default:
      return "";
  }
}

function sanitizePhone(raw: string): string {
  return raw.replace(/[^\d\s\-+()\[\]]/g, "");
}

function trimFormData(form: FormData): FormData {
  return {
    firstname: form.firstname.trim(),
    lastname:  form.lastname.trim(),
    email:     form.email.trim(),
    phone:     form.phone.trim(),
    location:  form.location.trim(),
    type:      form.type,
  };
}

// ── Toast ─────────────────────────────────────────────────────────────────────

function Toast({ type, message, onDismiss }: { type: ToastType; message: string; onDismiss: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 3500);
    return () => clearTimeout(t);
  }, [onDismiss]);

  const isSuccess = type === "success";
  return createPortal(
    <div
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] flex items-center gap-3 px-4 py-3 rounded-2xl shadow-2xl text-sm font-medium"
      style={{ animation: "toastIn 0.25s ease both", minWidth: 260, background: isSuccess ? "#111827" : "#7f1d1d", color: "#fff" }}
    >
      <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0"
        style={{ background: isSuccess ? "#22c55e" : "#ef4444" }}>
        <i className={`ti ${isSuccess ? "ti-check" : "ti-alert-circle"} text-white`} style={{ fontSize: 14 }} />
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

// ── Bulk Delete Modal ─────────────────────────────────────────────────────────

function BulkDeleteModal({ count, onConfirm, onCancel }: { count: number; onConfirm: () => void; onCancel: () => void }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onCancel]);

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 px-4"
      onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}
    >
      <div
        className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-sm p-7 shadow-2xl"
        style={{ animation: "scaleIn 0.18s ease both" }}
      >
        <div className="w-12 h-12 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center mb-5">
          <i className="ti ti-trash text-red-500" style={{ fontSize: 22 }} />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          Delete {count} customer{count !== 1 ? "s" : ""}?
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-7">
          {count === 1
            ? "This customer will be permanently removed and cannot be recovered."
            : `These ${count} customers will be permanently removed and cannot be recovered.`}
        </p>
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

// ── Paginator ─────────────────────────────────────────────────────────────────

function Paginator({ currentPage, totalPages, totalItems, itemsPerPage, onPageChange, onPageSizeChange }: {
  currentPage: number; totalPages: number; totalItems: number; itemsPerPage: number;
  onPageChange: (page: number) => void; onPageSizeChange: (size: number) => void;
}) {
  const [inputVal, setInputVal] = useState(String(currentPage));
  useEffect(() => { setInputVal(String(currentPage)); }, [currentPage]);

  const start = Math.min((currentPage - 1) * itemsPerPage + 1, totalItems);
  const end   = Math.min(currentPage * itemsPerPage, totalItems);

  function handleInputChange(raw: string) {
    const digits = raw.replace(/\D/g, "");
    if (digits === "") { setInputVal(""); return; }
    const n = Math.min(Math.max(1, parseInt(digits, 10)), totalPages);
    setInputVal(String(n));
  }

  function commitInput() {
    const n = parseInt(inputVal, 10);
    if (!isNaN(n) && n >= 1 && n <= totalPages) onPageChange(n);
    else setInputVal(String(currentPage));
  }

  const navBtn = "w-7 h-7 flex items-center justify-center rounded-lg border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 hover:border-gray-400 dark:hover:border-gray-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors";

  return (
    <div className="flex items-center gap-2 flex-wrap text-xs text-gray-500 dark:text-gray-400">
      <select value={itemsPerPage} onChange={(e) => onPageSizeChange(Number(e.target.value))}
        className="text-xs px-1.5 py-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 focus:outline-none cursor-pointer">
        {PAGE_SIZE_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
      <span className="whitespace-nowrap">rows per page</span>
      <span className="text-gray-300 dark:text-gray-600 mx-0.5">·</span>
      <span className="whitespace-nowrap">{start}–{end} of {totalItems}</span>
      <span className="text-gray-300 dark:text-gray-600 mx-0.5">·</span>
      <input type="text" inputMode="numeric" value={inputVal}
        onChange={(e) => handleInputChange(e.target.value)}
        onBlur={commitInput}
        onKeyDown={(e) => { if (e.key === "Enter") { commitInput(); (e.target as HTMLInputElement).blur(); } }}
        className="w-10 h-7 text-center text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-500" />
      <span className="whitespace-nowrap">of {totalPages} {totalPages === 1 ? "page" : "pages"}</span>
      <button onClick={() => onPageChange(currentPage - 1)} disabled={currentPage === 1} className={navBtn}>
        <i className="ti ti-chevron-left" style={{ fontSize: 13 }} />
      </button>
      <button onClick={() => onPageChange(currentPage + 1)} disabled={currentPage === totalPages} className={navBtn}>
        <i className="ti ti-chevron-right" style={{ fontSize: 13 }} />
      </button>
    </div>
  );
}

// ── Create Contact Modal ──────────────────────────────────────────────────────

function CreateContactModal({ onClose, onCreate }: {
  onClose:  () => void;
  onCreate: (data: Partial<Customer>) => boolean;
}) {
  const [step,    setStep]    = useState<ModalStep>("form");
  const [form,    setForm]    = useState<FormData>({ firstname: "", lastname: "", email: "", phone: "", location: "", type: "active" });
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

  function handleChange(key: keyof FormData, rawValue: string) {
    let value = key === "phone" ? sanitizePhone(rawValue) : rawValue;
    if (key !== "phone") value = value.replace(/\s{2,}/g, " ");
    if (key === "email") value = value.trimStart();

    setForm((f) => ({ ...f, [key]: value }));
    if (touched[key]) setErrors((e) => ({ ...e, [key]: validateField(key, value) }));
  }

  function handleBlur(key: keyof FormData) {
    setForm((prev) => {
      let value = prev[key] as string;
      if (key === "phone")    value = sanitizePhone(value);
      if (key === "email")    value = value.trim();
      if (key === "location") value = value.trim();
      return { ...prev, [key]: value };
    });
    setTouched((t) => ({ ...t, [key]: true }));
    setErrors((e) => ({ ...e, [key]: validateField(key, (form[key] as string)) }));
  }

  function validateAll(): boolean {
    const keys: (keyof FormData)[] = ["firstname", "lastname", "email", "phone", "location"];
    const newErrors:  Record<string, string>  = {};
    const newTouched: Record<string, boolean> = {};
    const trimmed = trimFormData(form);
    keys.forEach((k) => {
      newTouched[k] = true;
      const err = validateField(k, trimmed[k] as string);
      if (err) newErrors[k] = err;
    });
    setTouched(newTouched);
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  function handleSubmitClick() { if (validateAll()) setStep("confirm"); }

  function handleConfirm() {
    const trimmed = trimFormData(form);
    const ok = onCreate(trimmed);
    setStep(ok ? "success" : "failed");
  }

  const trimmedPreview = trimFormData(form);
  const confirmDetails = [
    { label: "Name",     value: `${trimmedPreview.firstname} ${trimmedPreview.lastname}` },
    { label: "Email",    value: trimmedPreview.email },
    { label: "Phone",    value: trimmedPreview.phone || "—" },
    { label: "Location", value: trimmedPreview.location || "—" },
    { label: "Type",     value: TYPE_LABEL[form.type] },
  ];

  function getFieldState(key: keyof FormData, maxLength?: number) {
    const hasError    = touched[key] && !!errors[key];
    const isSaturated = maxLength !== undefined && (form[key] as string).length >= maxLength;
    const isValid     = touched[key] && !errors[key] && !!(form[key] as string).trim();
    return { hasError, isSaturated, isValid };
  }

  function renderField(
    label:       string,
    key:         keyof FormData,
    placeholder: string,
    type         = "text",
    required     = false,
    maxLength?:  number,
  ) {
    const { hasError, isSaturated, isValid } = getFieldState(key, maxLength);
    const currentLength = (form[key] as string).length;

    const borderClass = hasError
      ? "border-red-400 focus:ring-red-400 bg-red-50/30 dark:bg-red-900/10"
      : isSaturated
      ? "border-orange-400 focus:ring-orange-400 bg-orange-50/40 dark:bg-orange-900/10"
      : isValid
      ? "border-green-400 focus:ring-green-400"
      : "border-gray-200 dark:border-gray-700 focus:ring-brand-500";

    const trailingIcon = hasError
      ? <i className="ti ti-alert-circle text-red-400"      style={{ fontSize: 15 }} />
      : isSaturated
      ? <i className="ti ti-alert-triangle text-orange-400" style={{ fontSize: 15 }} />
      : isValid
      ? <i className="ti ti-circle-check text-green-400"    style={{ fontSize: 15 }} />
      : null;

    return (
      <div>
        <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">
          {label}{required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
        <div className="relative">
          <input
            type={type}
            value={form[key] as string}
            placeholder={placeholder}
            maxLength={maxLength}
            inputMode={key === "phone" ? "tel" : undefined}
            onChange={(e) => handleChange(key, e.target.value)}
            onBlur={() => handleBlur(key)}
            className={`w-full px-3.5 py-2.5 text-sm rounded-xl border transition-colors pr-9 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 ${borderClass}`}
          />
          {touched[key] && trailingIcon && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
              {trailingIcon}
            </div>
          )}
        </div>

        {hasError && (
          <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
            <i className="ti ti-info-circle" style={{ fontSize: 11 }} />{errors[key]}
          </p>
        )}

        {!hasError && isSaturated && (
          <p className="text-xs text-orange-500 mt-1 flex items-center gap-1">
            <i className="ti ti-alert-triangle" style={{ fontSize: 11 }} />
            Character limit reached ({maxLength}/{maxLength})
          </p>
        )}

        {maxLength && !hasError && !isSaturated && (
          <p className="text-xs mt-1 text-right text-gray-400">
            {currentLength}/{maxLength}
          </p>
        )}
      </div>
    );
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 px-4 py-6 overflow-y-auto"
      onClick={(e) => { if (e.target === e.currentTarget && step === "form") onClose(); }}
    >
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
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
            {trimmedPreview.firstname} {trimmedPreview.lastname} has been added to your contacts.
          </p>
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
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Something went wrong while creating the contact. Please try again.</p>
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
              <p className="text-sm text-gray-500 dark:text-gray-400">Please review the details below before saving.</p>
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
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-lg shadow-2xl overflow-hidden my-auto"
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
              {renderField("First name", "firstname", "e.g. Maria",  "text", true, 50)}
              {renderField("Last name",  "lastname",  "e.g. Santos", "text", true, 50)}
            </div>
            {renderField("Email address", "email",    "e.g. maria@email.com",  "email", true,  100)}
            {renderField("Phone number",  "phone",    "e.g. +63 917 123 4567", "tel",   false, 20)}
            {renderField("Location",      "location", "e.g. Makati City",      "text",  false, 100)}
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Customer type</label>
              <div className="relative">
                <select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as CustomerType }))}
                  className="w-full appearance-none pl-3.5 pr-9 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer">
                  {CUSTOMER_TYPES.map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
                </select>
                <i className="ti ti-chevron-down absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 13 }} />
              </div>
            </div>
          </div>
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30">
            <button onClick={onClose} className="px-5 py-2.5 text-sm font-medium rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">Cancel</button>
            <button onClick={handleSubmitClick} className="px-5 py-2.5 text-sm font-medium rounded-xl bg-brand-600 hover:bg-brand-700 text-white transition-colors inline-flex items-center gap-2">
              <i className="ti ti-user-plus" style={{ fontSize: 15 }} />Create contact
            </button>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}

// ── Import Contacts Modal ─────────────────────────────────────────────────────

function ImportContactsModal({ onClose }: { onClose: () => void }) {
  const [importStep, setImportStep] = useState<ImportStep>("upload");
  const [file,       setFile]       = useState<File | null>(null);
  const [fileError,  setFileError]  = useState<string>("");
  const [dragging,   setDragging]   = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape" && importStep === "upload") onClose(); };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [onClose, importStep]);

  function handleFile(f: File | undefined) {
    setFileError("");
    if (!f) return;

    const validExtensions = [".csv", ".xlsx", ".xls"];
    const hasValidExt = validExtensions.some((ext) => f.name.toLowerCase().endsWith(ext));
    if (!hasValidExt) {
      setFileError("Invalid file type. Please upload a .csv, .xlsx, or .xls file.");
      return;
    }

    if (f.size > MAX_FILE_BYTES) {
      setFileError(`File is too large (${(f.size / 1024 / 1024).toFixed(1)} MB). Maximum allowed size is 10 MB.`);
      return;
    }

    if (f.size === 0) {
      setFileError("The selected file is empty. Please choose a valid file.");
      return;
    }

    setFile(f);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  }

  function handleImportConfirm() {
    setImportStep("success");
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 px-4"
      onClick={(e) => { if (e.target === e.currentTarget && importStep === "upload") onClose(); }}
    >
      <style>{`
        @keyframes slideUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
        @keyframes popIn   { from { opacity:0; transform:scale(0.88);      } to { opacity:1; transform:scale(1);      } }
      `}</style>

      {importStep === "success" && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-sm p-7 shadow-2xl text-center"
          style={{ animation: "popIn 0.25s cubic-bezier(0.34,1.56,0.64,1) both" }}>
          <div className="w-14 h-14 rounded-full bg-green-50 dark:bg-green-900/20 flex items-center justify-center mx-auto mb-4">
            <i className="ti ti-circle-check text-green-500" style={{ fontSize: 28 }} />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">Import started!</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">{file?.name} is being processed. Your contacts will appear shortly.</p>
          <button onClick={onClose} className="w-full py-2.5 text-sm font-semibold rounded-xl bg-green-500 hover:bg-green-600 text-white transition-colors">Done</button>
        </div>
      )}

      {importStep === "failed" && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-sm p-7 shadow-2xl text-center"
          style={{ animation: "popIn 0.25s cubic-bezier(0.34,1.56,0.64,1) both" }}>
          <div className="w-14 h-14 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center mx-auto mb-4">
            <i className="ti ti-circle-x text-red-500" style={{ fontSize: 28 }} />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">Import failed</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">We couldn't process your file. Please check the format and try again.</p>
          <div className="flex gap-3">
            <button onClick={onClose} className="flex-1 py-2.5 text-sm font-medium rounded-xl border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Dismiss</button>
            <button onClick={() => setImportStep("upload")} className="flex-1 py-2.5 text-sm font-semibold rounded-xl bg-red-500 hover:bg-red-600 text-white transition-colors inline-flex items-center justify-center gap-1.5">
              <i className="ti ti-refresh" style={{ fontSize: 14 }} />Try again
            </button>
          </div>
        </div>
      )}

      {importStep === "confirm" && file && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-sm shadow-2xl overflow-hidden"
          style={{ animation: "popIn 0.22s cubic-bezier(0.34,1.56,0.64,1) both" }}>
          <div className="px-6 pt-6 pb-5 flex flex-col gap-3">
            <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center">
              <i className="ti ti-upload text-blue-500" style={{ fontSize: 22 }} />
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-0.5">Confirm import</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">The following file will be imported. This action cannot be undone.</p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-800/60 rounded-xl px-4 py-3 flex flex-col gap-2 mt-1">
              {[
                { label: "File", value: file.name },
                { label: "Size", value: `${(file.size / 1024).toFixed(1)} KB` },
                { label: "Type", value: file.type || (file.name.split(".").pop()?.toUpperCase() ?? "Unknown") },
              ].map((d) => (
                <div key={d.label} className="flex items-start justify-between gap-4">
                  <span className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide flex-shrink-0">{d.label}</span>
                  <span className="text-xs font-medium text-gray-700 dark:text-gray-300 text-right break-all">{d.value || "—"}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex gap-3 px-6 pb-6">
            <button onClick={() => setImportStep("upload")} className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">Go back</button>
            <button onClick={handleImportConfirm} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 transition-colors inline-flex items-center justify-center gap-2">
              <i className="ti ti-upload" style={{ fontSize: 15 }} />Import
            </button>
          </div>
        </div>
      )}

      {importStep === "upload" && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-lg shadow-2xl overflow-hidden"
          style={{ animation: "slideUp 0.2s ease both" }}>
          <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
            <div>
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">Import contacts</h3>
              <p className="text-xs text-gray-400 mt-0.5">Upload a CSV or Excel file to bulk-add contacts.</p>
            </div>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
              <i className="ti ti-x" style={{ fontSize: 16 }} />
            </button>
          </div>
          <div className="px-6 py-5 flex flex-col gap-5">
            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              onClick={() => inputRef.current?.click()}
              className={`flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-8 cursor-pointer transition-colors ${
                dragging    ? "border-brand-500 bg-brand-50 dark:bg-brand-900/10"
                : fileError ? "border-red-400 bg-red-50/30 dark:bg-red-900/10"
                : file      ? "border-green-400 bg-green-50 dark:bg-green-900/10"
                : "border-gray-200 dark:border-gray-700 hover:border-brand-400 hover:bg-gray-50 dark:hover:bg-gray-800/50"
              }`}
            >

              <input
                ref={inputRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                className="hidden"
                onChange={(e) => { handleFile(e.target.files?.[0]); e.target.value = ""; }}
              />
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                fileError ? "bg-red-100 dark:bg-red-900/20"
                : file    ? "bg-green-100 dark:bg-green-900/20"
                : "bg-gray-100 dark:bg-gray-800"
              }`}>
                <i className={`ti ${
                  fileError ? "ti-alert-circle text-red-500"
                  : file    ? "ti-circle-check text-green-500"
                  : "ti-upload text-gray-400"
                }`} style={{ fontSize: 22 }} />
              </div>
              {fileError ? (
                <div className="text-center">
                  <p className="text-sm font-semibold text-red-600 dark:text-red-400">{fileError}</p>
                  <p className="text-xs text-gray-400 mt-0.5">Click to choose a different file</p>
                </div>
              ) : file ? (
                <div className="text-center">
                  <p className="text-sm font-semibold text-gray-800 dark:text-white">{file.name}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{(file.size / 1024).toFixed(1)} KB · Click to replace</p>
                </div>
              ) : (
                <div className="text-center">
                  <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                    Click to upload <span className="text-brand-600 dark:text-brand-400">or drag & drop</span>
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">CSV, XLSX, XLS — max 10 MB</p>
                </div>
              )}
            </div>
            <div className="rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
              <div className="px-4 py-2.5 bg-gray-50 dark:bg-gray-800/60 flex items-center gap-2 border-b border-gray-100 dark:border-gray-800">
                <i className="ti ti-info-circle text-gray-400" style={{ fontSize: 14 }} />
                <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Required format</span>
              </div>
              <div className="px-4 py-3">
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Your file must include a header row with these columns (in any order):</p>
                <div className="flex flex-wrap gap-1.5">
                  {FORMAT_COLS.map((col) => (
                    <span key={col} className="inline-flex items-center px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 text-xs font-mono font-medium text-gray-600 dark:text-gray-300">{col}</span>
                  ))}
                </div>
                <p className="text-xs text-gray-400 mt-2.5">
                  For <span className="font-mono font-semibold">type</span>, accepted values are:{" "}
                  <span className="font-mono">vip, active, inactive, lead, institutional</span>.
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30">
            <button onClick={onClose} className="px-5 py-2.5 text-sm font-medium rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">Cancel</button>
            <button
              disabled={!file || !!fileError}
              onClick={() => { if (file && !fileError) setImportStep("confirm"); }}
              className="px-5 py-2.5 text-sm font-medium rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-colors inline-flex items-center gap-2">
              <i className="ti ti-upload" style={{ fontSize: 15 }} />Import
            </button>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}

// ── Customer Table ────────────────────────────────────────────────────────────

function CustomerTable({
  customers,
  onSelect,
  onDelete,
  isLeads,
}: {
  customers: Customer[];
  onSelect:  (id: number) => void;
  onDelete:  (ids: number[]) => void;
  isLeads:   boolean;
}) {
  const [search,       setSearch]       = useState("");
  const [typeFilter,   setTypeFilter]   = useState<CustomerType | "all">("all");
  const [currentPage,  setCurrentPage]  = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(ITEMS_PER_PAGE);
  const [checked,      setChecked]      = useState<Set<number>>(new Set());
  const [showConfirm,  setShowConfirm]  = useState(false);

  const filtered = customers.filter((c) => {
    const q           = search.toLowerCase();
    const matchSearch = `${c.firstname} ${c.lastname}`.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.phone.includes(q);
    const matchType   = typeFilter === "all" || c.type === typeFilter;
    return matchSearch && matchType;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage));
  const activePage = Math.min(currentPage, totalPages);
  const start      = (activePage - 1) * itemsPerPage;
  const paginated  = filtered.slice(start, start + itemsPerPage);

  useEffect(() => { setCurrentPage(1); }, [search, typeFilter, itemsPerPage]);
  useEffect(() => { setChecked(new Set()); }, [customers]);

  const pageIds     = paginated.map((c) => c.id);
  const allChecked  = pageIds.length > 0 && pageIds.every((id) => checked.has(id));
  const someChecked = pageIds.some((id) => checked.has(id));
  const selCount    = checked.size;

  function toggleCheck(id: number, e: React.MouseEvent) {
    e.stopPropagation();
    setChecked((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }

  function toggleAll() {
    if (allChecked) setChecked((prev) => { const n = new Set(prev); pageIds.forEach((id) => n.delete(id)); return n; });
    else            setChecked((prev) => { const n = new Set(prev); pageIds.forEach((id) => n.add(id));    return n; });
  }

  function handleDeleteConfirmed() {
    onDelete(Array.from(checked));
    setChecked(new Set());
    setShowConfirm(false);
  }

  const presentTypes = Array.from(new Set(customers.map((c) => c.type)));

  return (
    <>
      <div className="flex flex-col gap-3">
        {/* Toolbar */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-shrink-0">
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as CustomerType | "all")}
                className="appearance-none pl-3 pr-7 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 focus:outline-none focus:ring-1 focus:ring-brand-500 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                <option value="all">All types</option>
                {presentTypes.map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
              </select>
              <i className="ti ti-chevron-down absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 11 }} />
            </div>
            <button className="flex-shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
              <i className="ti ti-layout-columns" style={{ fontSize: 13 }} />
              <span className="hidden sm:inline">Customize columns</span>
              <span className="sm:hidden">Columns</span>
            </button>
            <div className="relative flex-1 min-w-[160px]">
              <i className="ti ti-search absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 13 }} />
              <input type="text" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-brand-500 w-full" />
              {search && (
                <button onClick={() => setSearch("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors">
                  <i className="ti ti-x" style={{ fontSize: 11 }} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Bulk action bar */}
        {selCount > 0 && (
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl"
            style={{ animation: "fadeIn 0.15s ease both" }}>
            <span className="text-sm font-semibold text-blue-700 dark:text-blue-400">{selCount} selected</span>
            <div className="flex items-center gap-2">
              <button onClick={() => setChecked(new Set())} className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline transition-colors">Clear</button>
              <button onClick={() => setShowConfirm(true)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-500 hover:bg-red-600 text-white transition-colors">
                <i className="ti ti-trash" style={{ fontSize: 13 }} />Delete {selCount}
              </button>
            </div>
          </div>
        )}

        <p className="text-xs text-gray-400 dark:text-gray-500 px-1">
          {filtered.length} {isLeads ? "lead" : "contact"}{filtered.length !== 1 ? "s" : ""}
          {typeFilter !== "all" && <span className="ml-1">· filtered by <strong className="text-gray-600 dark:text-gray-300">{TYPE_LABEL[typeFilter as CustomerType]}</strong></span>}
        </p>

        {/* Table */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[580px]">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800 bg-gray-50/80 dark:bg-gray-800/40">
                  <th className="w-10 px-4 py-2.5 text-left">
                    <button onClick={toggleAll}
                      className={`w-3.5 h-3.5 rounded flex items-center justify-center border transition-colors ${
                        allChecked  ? "bg-blue-600 border-blue-600"
                        : someChecked ? "bg-blue-100 border-blue-400 dark:bg-blue-900/30 dark:border-blue-500"
                        : "border-gray-300 dark:border-gray-600 hover:border-blue-400"
                      }`}
                      aria-label="Select all on page">
                      {allChecked   && <i className="ti ti-check text-white"                        style={{ fontSize: 9 }} />}
                      {!allChecked && someChecked && <i className="ti ti-minus text-blue-500 dark:text-blue-400" style={{ fontSize: 9 }} />}
                    </button>
                  </th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide whitespace-nowrap">Name</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide whitespace-nowrap hidden sm:table-cell">Email</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide whitespace-nowrap hidden sm:table-cell">Phone number</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide whitespace-nowrap hidden md:table-cell">Creation date</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide whitespace-nowrap">Customer type</th>
                  <th className="w-10 px-4 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {paginated.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-12 text-center text-sm text-gray-400 dark:text-gray-500">No contacts found.</td></tr>
                ) : (
                  paginated.map((c, i) => {
                    const typeStyle = TYPE_STYLE[c.type] ?? TYPE_STYLE.lead;
                    const isChecked = checked.has(c.id);
                    return (
                      <tr key={c.id}
                        className={`group transition-colors ${isChecked ? "bg-blue-50/60 dark:bg-blue-900/10" : "hover:bg-gray-50 dark:hover:bg-gray-800/50"} ${i !== paginated.length - 1 ? "border-b border-gray-100 dark:border-gray-800" : ""}`}>
                        <td className="px-4 py-3" onClick={(e) => toggleCheck(c.id, e)}>
                          <button
                            className={`w-3.5 h-3.5 rounded flex items-center justify-center border transition-colors ${
                              isChecked ? "bg-blue-600 border-blue-600" : "border-gray-300 dark:border-gray-600 hover:border-blue-400"
                            }`}
                            aria-label={`Select ${c.firstname} ${c.lastname}`}>
                            {isChecked && <i className="ti ti-check text-white" style={{ fontSize: 9 }} />}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <button onClick={() => onSelect(c.id)}
                            className="text-sm font-semibold text-gray-900 dark:text-white underline underline-offset-2 decoration-gray-300 dark:decoration-gray-600 hover:text-brand-600 dark:hover:text-brand-400 hover:decoration-brand-500 transition-colors text-left">
                            {c.firstname} {c.lastname}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-400 dark:text-gray-500 hidden sm:table-cell">{c.email}</td>
                        <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 hidden sm:table-cell">{c.phone}</td>
                        <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap hidden md:table-cell">{c.created}</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold" style={{ background: typeStyle.bg, color: typeStyle.color }}>
                            {TYPE_LABEL[c.type] ?? c.type}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          {!isChecked && (
                            <button
                              onClick={(e) => { e.stopPropagation(); setChecked(new Set([c.id])); setShowConfirm(true); }}
                              className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-400 dark:text-gray-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors opacity-0 group-hover:opacity-100"
                              title="Delete customer"
                              aria-label="Delete customer">
                              <i className="ti ti-trash" style={{ fontSize: 14 }} />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          {filtered.length > 0 && (
            <div className="flex items-center justify-end px-4 py-3 border-t border-gray-100 dark:border-gray-800">
              <Paginator
                currentPage={activePage}
                totalPages={totalPages}
                totalItems={filtered.length}
                itemsPerPage={itemsPerPage}
                onPageChange={(p) => setCurrentPage(p)}
                onPageSizeChange={(s) => { setItemsPerPage(s); setCurrentPage(1); }}
              />
            </div>
          )}
        </div>
      </div>

      {showConfirm && (
        <BulkDeleteModal
          count={checked.size}
          onConfirm={handleDeleteConfirmed}
          onCancel={() => { setShowConfirm(false); setChecked(new Set()); }}
        />
      )}

      <style>{`@keyframes fadeIn { from { opacity:0; transform:translateY(-4px); } to { opacity:1; transform:translateY(0); } }`}</style>
    </>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function ViewCustomers({ onNavigateToSupport }: ViewCustomersProps) {
  const [customers,  setCustomers]  = useState<Customer[]>(ALL_CUSTOMERS);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [mainTab,    setMainTab]    = useState<MainTab>("all");
  const [showCreate, setShowCreate] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [toast,      setToast]      = useState<{ type: ToastType; message: string } | null>(null);
  const [isLoading,  setIsLoading]  = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setIsLoading(false), 800);
    return () => clearTimeout(t);
  }, []);

  const selected = customers.find((c) => c.id === selectedId) ?? null;

  const datasetMap: Record<MainTab, Customer[]> = {
    all:        customers.filter((c) => c.type !== "lead"),
    group:      customers.filter((c) => c.type === "institutional"),
    individual: customers.filter((c) => c.type !== "lead" && c.type !== "institutional"),
    leads:      customers.filter((c) => c.type === "lead"),
  };

  const dataset = datasetMap[mainTab];
  const isLeads = mainTab === "leads";

  function handleUpdate(updated: Customer) {
    setCustomers((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  }

  function handleConcernStatusChange(concernId: string, status: ConcernStatus) {
    setCustomers((prev) =>
      prev.map((c) => ({
        ...c,
        concerns: (c.concerns ?? []).map((concern) =>
          concern.id === concernId ? { ...concern, status } : concern
        ),
      }))
    );
  }

  function handleDelete(ids: number[]) {
    try {
      setCustomers((prev) => prev.filter((c) => !ids.includes(c.id)));
      setSelectedId(null);
      setToast({
        type: "success",
        message: ids.length === 1 ? "Customer deleted successfully." : `${ids.length} customers deleted successfully.`,
      });
    } catch {
      setToast({ type: "error", message: "Failed to delete. Please try again." });
    }
  }


  function handleCreate(data: Partial<Customer>): boolean {
    try {
      const firstname = (data.firstname ?? "").trim();
      const lastname  = (data.lastname  ?? "").trim();
      const email     = (data.email     ?? "").trim();

      if (!firstname || !lastname || !email) return false;

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return false;

      const validTypes: CustomerType[] = ["vip", "active", "inactive", "lead", "institutional"];
      const type: CustomerType = validTypes.includes(data.type as CustomerType)
        ? (data.type as CustomerType)
        : "active";

      const newCustomer: Customer = {
        id:           Date.now(),
        initials:     `${firstname[0]}${lastname[0]}`.toUpperCase(),
        avatarIndex:  Math.floor(Math.random() * AVATAR_STYLES.length),
        firstname,
        lastname,
        email,
        phone:        (data.phone    ?? "").trim(),
        location:     (data.location ?? "").trim(),
        type,
        created:      new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
        openTickets:  0,
        totalOrders:  0,
        totalSpend:   "₱0",
        orders:       [],
        feedback:     [],
        interactions: [],
        concerns:     [],
      };
      setCustomers((prev) => [newCustomer, ...prev]);
      return true;
    } catch {
      return false;
    }
  }

  // ── Detail view ──────────────────────────────────────────────────────────────
  if (selected) {
    return (
      <>
        <div className="-m-4 sm:-m-6">
          {isLoading ? (
            <CustomerDetailSkeleton />
          ) : (
            <CustomerDetail
              customer={selected}
              onBack={() => setSelectedId(null)}
              onUpdate={handleUpdate}
              onConcernStatusChange={handleConcernStatusChange}
              onDelete={(id) => handleDelete([id])}
              onNavigateToSupport={onNavigateToSupport}
            />
          )}
          <style>{`.scrollbar-hide { scrollbar-width: none; } .scrollbar-hide::-webkit-scrollbar { display: none; }`}</style>
        </div>
        {toast && <Toast type={toast.type} message={toast.message} onDismiss={() => setToast(null)} />}
      </>
    );
  }

  // ── List view ────────────────────────────────────────────────────────────────
  return (
    <>
      <div className="p-4 sm:p-6 mx-auto w-full flex flex-col gap-5">
        <div className="flex items-start sm:items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white/90">Customer Profiles</h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Manage customer accounts and contact information.</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 text-sm font-medium rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
              <i className="ti ti-user-plus" style={{ fontSize: 15 }} />
              <span className="hidden xs:inline">Create a contact</span>
              <span className="xs:hidden">Create</span>
            </button>
            <button onClick={() => setShowImport(true)}
              className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 text-sm font-medium rounded-xl bg-brand-600 hover:bg-brand-700 text-white transition-colors">
              <i className="ti ti-upload" style={{ fontSize: 15 }} />
              <span className="hidden xs:inline">Import contacts</span>
              <span className="xs:hidden">Import</span>
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 dark:border-gray-800">
          <div className="flex gap-0 overflow-x-auto scrollbar-hide -mb-px">
            {MAIN_TABS.map((tab, idx) => {
              const isActive  = mainTab === tab.key;
              const prevTab   = MAIN_TABS[idx - 1];
              const showDivider = prevTab && prevTab.group !== tab.group;
              return (
                <div key={tab.key} className="flex items-center flex-shrink-0">
                  {showDivider && (
                    <div className="self-stretch flex items-center mx-1">
                      <div className="h-5 w-px bg-gray-200 dark:bg-gray-700" />
                    </div>
                  )}
                  <button
                    onClick={() => { setMainTab(tab.key); setSelectedId(null); }}
                    style={{ marginBottom: "-1px" }}
                    className={`inline-flex items-center gap-2 px-3 sm:px-4 py-3 text-sm font-medium border-b-2 transition-all whitespace-nowrap ${
                      isActive ? "border-brand-500 text-brand-600 dark:text-brand-400" : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
                    }`}
                  >
                    {tab.label}
                    <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-xs font-bold bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400">
                      {datasetMap[tab.key].length}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {isLoading ? (
          <CustomerTableSkeleton />
        ) : (
          <CustomerTable
            customers={dataset}
            onSelect={(id) => { if (!isLeads) setSelectedId(id); }}
            onDelete={handleDelete}
            isLeads={isLeads}
          />
        )}
      </div>

      {showCreate && <CreateContactModal onClose={() => setShowCreate(false)} onCreate={handleCreate} />}
      {showImport && <ImportContactsModal onClose={() => setShowImport(false)} />}
      {toast && <Toast type={toast.type} message={toast.message} onDismiss={() => setToast(null)} />}
      <style>{`.scrollbar-hide { scrollbar-width: none; } .scrollbar-hide::-webkit-scrollbar { display: none; }`}</style>
    </>
  );
}