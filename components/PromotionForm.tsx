"use client";

import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import type { MarketingChannel, CreatePromotionPayload } from "./types";
import { ALL_CUSTOMERS, CUSTOMER_GROUPS } from "./data";

const ALL_CHANNELS: { value: MarketingChannel; label: string; icon: string }[] = [
  { value: "in-app", label: "In-App", icon: "ti-device-mobile" },
  { value: "email",  label: "Email",  icon: "ti-mail"          },
];

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const CUST_PER_PAGE = 6;

// ─── Helpers ──────────────────────────────────────────────────────────────────
const MONTH_NAMES = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
];
const DAY_HEADERS = ["Su","Mo","Tu","We","Th","Fr","Sa"];

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}
function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}
function parseDateStr(str: string): Date | null {
  if (!str) return null;
  const [y, m, d] = str.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}
function formatDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
function formatDisplayDate(str: string): string {
  const d = parseDateStr(str);
  if (!d) return "mm/dd/yyyy";
  return `${String(d.getMonth() + 1).padStart(2,"0")}/${String(d.getDate()).padStart(2,"0")}/${d.getFullYear()}`;
}
function formatDisplayTime(str: string): string {
  if (!str) return "--:-- --";
  const [hRaw, min] = str.split(":").map(Number);
  const ampm = hRaw >= 12 ? "PM" : "AM";
  const h = hRaw % 12 === 0 ? 12 : hRaw % 12;
  return `${String(h).padStart(2,"0")}:${String(min).padStart(2,"0")} ${ampm}`;
}

// ─── Sanitization ─────────────────────────────────────────────────────────────
function sanitizeText(raw: string): string {
  return raw
    .replace(/\0/g, "")
    .replace(/<[^>]*>/g, "")
    .replace(/  +/g, " ")
    .replace(/</g, "\u003C")
    .replace(/>/g, "\u003E");
}
function detectSuspiciousInput(raw: string): boolean {
  const patterns = [
    /<script/i, /javascript:/i, /on\w+\s*=/i,
    /data:\s*text\/html/i, /vbscript:/i, /expression\s*\(/i,
  ];
  return patterns.some((p) => p.test(raw));
}
function normalizeText(value: string): string {
  const sanitized = sanitizeText(value);
  return sanitized.replace(/^ +/, "").replace(/ {2,}/g, " ");
}

// ─── Validation helpers ────────────────────────────────────────────────────────
const TITLE_MAX   = 100;
const MESSAGE_MAX = 280;

function validateTitle(val: string): string {
  const v = val.trim();
  if (!v) return "Promotion title is required.";
  if (v.length < 3) return "Title must be at least 3 characters.";
  if (v.length > TITLE_MAX) return `Title cannot exceed ${TITLE_MAX} characters.`;
  return "";
}
function validateMessage(val: string, required = true): string {
  const v = val.trim();
  if (required && !v) return "Message is required.";
  if (v && v.length < 10) return "Message must be at least 10 characters.";
  if (v.length > MESSAGE_MAX) return `Message cannot exceed ${MESSAGE_MAX} characters.`;
  return "";
}

function Req() {
  return <span className="text-red-500 ml-0.5">*</span>;
}

function FieldLabel({ children, optional }: { children: React.ReactNode; optional?: boolean }) {
  return (
    <label className="flex items-center gap-1 text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1.5">
      {children}
      {optional && (
        <span className="ml-1 text-[10px] font-semibold text-gray-400 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded-full uppercase tracking-wide normal-case">
          Optional
        </span>
      )}
    </label>
  );
}

// ─── Sanitize warning banner ───────────────────────────────────────────────────
function SanitizeWarning({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 mt-1">
      <i className="ti ti-shield-exclamation" style={{ fontSize: 12 }} />
      {message}
    </p>
  );
}

// ─── Toast notification ────────────────────────────────────────────────────────
type ToastVariant = "success" | "error";

function Toast({
  variant, title, message, onClose,
}: {
  variant: ToastVariant; title: string; message: string; onClose: () => void;
}) {
  useEffect(() => {
    const t = setTimeout(onClose, 5000);
    return () => clearTimeout(t);
  }, [onClose]);

  const isSuccess = variant === "success";

  return createPortal(
    <div
      role="alert" aria-live="polite"
      className={`
        fixed bottom-6 right-6 z-[9999] flex items-start gap-3
        px-4 py-3.5 rounded-2xl border shadow-2xl max-w-sm w-full
        bg-white dark:bg-gray-900
        ${isSuccess ? "border-green-200 dark:border-green-500/20" : "border-red-200 dark:border-red-500/20"}
      `}
      style={{ animation: "toastIn 0.3s cubic-bezier(0.34,1.56,0.64,1) both" }}
    >
      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${isSuccess ? "bg-green-50 dark:bg-green-500/10" : "bg-red-50 dark:bg-red-500/10"}`}>
        <i className={`ti ${isSuccess ? "ti-circle-check" : "ti-circle-x"}`} style={{ fontSize: 16, color: isSuccess ? "#16a34a" : "#dc2626" }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-semibold ${isSuccess ? "text-green-800 dark:text-green-300" : "text-red-800 dark:text-red-300"}`}>{title}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 leading-relaxed">{message}</p>
      </div>
      <button onClick={onClose} aria-label="Dismiss notification" className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 flex-shrink-0 mt-0.5 transition-colors">
        <i className="ti ti-x" style={{ fontSize: 13 }} />
      </button>
      <div className={`absolute bottom-0 left-0 h-0.5 rounded-full ${isSuccess ? "bg-green-500" : "bg-red-500"}`} style={{ animation: "toastBar 5s linear forwards" }} />
      <style>{`
        @keyframes toastIn  { from { opacity:0; transform:translateY(12px) scale(0.95) } to { opacity:1; transform:translateY(0) scale(1) } }
        @keyframes toastBar { from { width:100% } to { width:0% } }
      `}</style>
    </div>,
    document.body
  );
}

// ─── Confirm Modal ─────────────────────────────────────────────────────────────
function ConfirmModal({
  icon, iconBg, iconColor, title, description,
  confirmLabel, confirmBg, onClose, onConfirm, isLoading,
}: {
  icon: string; iconBg: string; iconColor: string;
  title: string; description: React.ReactNode;
  confirmLabel: string; confirmBg: string;
  onClose: () => void; onConfirm: () => void; isLoading?: boolean;
}) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60"
      style={{ animation: "fadeIn 0.15s ease both" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-sm shadow-2xl overflow-hidden" style={{ animation: "slideUp 0.2s ease both" }}>
        <div className="px-6 pt-6 pb-4 flex flex-col items-center text-center gap-3">
          <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: iconBg }}>
            <i className={`ti ${icon}`} style={{ fontSize: 22, color: iconColor }} />
          </div>
          <div>
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">{title}</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">{description}</p>
          </div>
        </div>
        <div className="flex gap-3 px-6 pb-6">
          <button onClick={onClose} disabled={isLoading} className="flex-1 py-2.5 text-sm font-medium rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors disabled:opacity-50">Cancel</button>
          <button onClick={onConfirm} disabled={isLoading} className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 text-sm font-semibold rounded-xl text-white transition-colors disabled:opacity-50" style={{ background: confirmBg }}>
            {isLoading ? <><i className="ti ti-loader-2 animate-spin" style={{ fontSize: 14 }} />Processing...</> : confirmLabel}
          </button>
        </div>
      </div>
      <style>{`
        @keyframes fadeIn  { from { opacity: 0 } to { opacity: 1 } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(10px) } to { opacity: 1; transform: translateY(0) } }
      `}</style>
    </div>,
    document.body
  );
}

// ─── Custom DatePicker ────────────────────────────────────────────────────────
function DatePicker({
  value, onChange, hasError, minDate,
}: {
  value: string; onChange: (v: string) => void; hasError?: boolean; minDate?: string;
}) {
  const today = new Date();
  const minDateStr = minDate ?? formatDateStr(today);
  const minParsed  = parseDateStr(minDateStr)!;

  const [open, setOpen] = useState(false);
  const parsed = parseDateStr(value);
  const [viewYear,  setViewYear]  = useState(parsed?.getFullYear()  ?? today.getFullYear());
  const [viewMonth, setViewMonth] = useState(parsed?.getMonth()     ?? today.getMonth());
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  function prevMonth() {
    const prevY = viewMonth === 0 ? viewYear - 1 : viewYear;
    const prevM = viewMonth === 0 ? 11 : viewMonth - 1;
    if (prevY < minParsed.getFullYear()) return;
    if (prevY === minParsed.getFullYear() && prevM < minParsed.getMonth()) return;
    setViewYear(prevY); setViewMonth(prevM);
  }
  function nextMonth() {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  }

  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  const firstDay    = getFirstDayOfMonth(viewYear, viewMonth);
  const cells: (number | null)[] = [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];

  const selectedDate = parseDateStr(value);
  const todayStr     = formatDateStr(today);

  function isPast(day: number): boolean {
    const ds  = new Date(viewYear, viewMonth, day);
    const min = new Date(minParsed.getFullYear(), minParsed.getMonth(), minParsed.getDate());
    return ds < min;
  }
  const canGoPrev = !(viewYear === minParsed.getFullYear() && viewMonth === minParsed.getMonth());

  return (
    <div ref={containerRef} className="relative flex-1 min-w-0">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className={`
          w-full flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm text-left
          transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500/20
          ${hasError
            ? "border-red-400 bg-red-50/50 dark:bg-red-900/10"
            : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-600 focus:border-brand-500"}
        `}
      >
        <i className="ti ti-calendar text-gray-400 flex-shrink-0" style={{ fontSize: 13 }} />
        <span className={`truncate text-xs ${value ? "text-gray-800 dark:text-white" : "text-gray-400 dark:text-gray-500"}`}>
          {formatDisplayDate(value)}
        </span>
      </button>

      {open && (
        <div className="absolute z-[200] top-full mt-1.5 left-0 w-64 rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-xl overflow-hidden" style={{ animation: "dpSlide 0.15s ease both" }}>
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-800">
            <span className="text-sm font-semibold text-gray-800 dark:text-white flex items-center gap-1">
              {MONTH_NAMES[viewMonth]} {viewYear}
              <i className="ti ti-chevron-down text-gray-400" style={{ fontSize: 11 }} />
            </span>
            <div className="flex items-center gap-1">
              <button type="button" onClick={prevMonth} disabled={!canGoPrev} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-gray-500 dark:text-gray-400 disabled:opacity-30 disabled:cursor-not-allowed">
                <i className="ti ti-arrow-up" style={{ fontSize: 13 }} />
              </button>
              <button type="button" onClick={nextMonth} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-gray-500 dark:text-gray-400">
                <i className="ti ti-arrow-down" style={{ fontSize: 13 }} />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-7 px-3 pt-2.5 pb-1">
            {DAY_HEADERS.map(h => (<div key={h} className="text-center text-[10px] font-semibold text-gray-400 dark:text-gray-500 py-1">{h}</div>))}
          </div>
          <div className="grid grid-cols-7 px-3 pb-2">
            {cells.map((day, i) => {
              if (!day) return <div key={`e-${i}`} />;
              const ds         = formatDateStr(new Date(viewYear, viewMonth, day));
              const isToday    = ds === todayStr;
              const isSelected = selectedDate && formatDateStr(selectedDate) === ds;
              const past       = isPast(day);
              return (
                <button key={day} type="button" disabled={past}
                  onClick={() => { if (past) return; onChange(formatDateStr(new Date(viewYear, viewMonth, day))); setOpen(false); }}
                  className={`h-8 w-full flex items-center justify-center rounded-lg text-xs font-medium transition-all ${
                    past ? "text-gray-300 dark:text-gray-600 cursor-not-allowed"
                    : isSelected ? "bg-brand-500 text-white"
                    : isToday ? "bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 font-semibold"
                    : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"}`}
                >
                  {day}
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between px-4 py-2.5 border-t border-gray-100 dark:border-gray-800">
            <button type="button" onClick={() => { onChange(""); setOpen(false); }} className="text-xs font-medium text-brand-500 dark:text-brand-400 hover:underline">Clear</button>
            <button type="button" onClick={() => { onChange(todayStr); setOpen(false); }} className="text-xs font-medium text-brand-500 dark:text-brand-400 hover:underline">Today</button>
          </div>
        </div>
      )}
      <style>{`@keyframes dpSlide{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:translateY(0)}}`}</style>
    </div>
  );
}

// ─── Custom TimePicker ─────────────────────────────────────────────────────────
function TimePicker({ value, onChange, hasError }: { value: string; onChange: (v: string) => void; hasError?: boolean }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const parseTime = (str: string) => {
    if (!str) return { hour: 8, minute: 0, ampm: "AM" as "AM"|"PM" };
    const [h, m] = str.split(":").map(Number);
    return { hour: h % 12 === 0 ? 12 : h % 12, minute: m, ampm: (h >= 12 ? "PM" : "AM") as "AM"|"PM" };
  };

  const { hour: initH, minute: initM, ampm: initA } = parseTime(value);
  const [selHour,   setSelHour]   = useState(initH);
  const [selMinute, setSelMinute] = useState(initM);
  const [selAmpm,   setSelAmpm]   = useState<"AM"|"PM">(initA);

  const hourRef   = useRef<HTMLDivElement>(null!);
  const minuteRef = useRef<HTMLDivElement>(null!);

  useEffect(() => {
    const { hour, minute, ampm } = parseTime(value);
    setSelHour(hour); setSelMinute(minute); setSelAmpm(ampm);
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => {
      const itemH = 32;
      if (hourRef.current)   hourRef.current.scrollTop   = (selHour - 1)  * itemH - (hourRef.current.clientHeight   / 2 - itemH / 2);
      if (minuteRef.current) minuteRef.current.scrollTop = selMinute       * itemH - (minuteRef.current.clientHeight / 2 - itemH / 2);
    }, 50);
  }, [open]);

  function commit(h: number, m: number, a: "AM"|"PM") {
    let h24 = h % 12;
    if (a === "PM") h24 += 12;
    onChange(`${String(h24).padStart(2,"0")}:${String(m).padStart(2,"0")}`);
  }

  const HOURS   = Array.from({ length: 12 }, (_, i) => i + 1);
  const MINUTES = Array.from({ length: 60 }, (_, i) => i);
  const itemCls = (active: boolean) =>
    `w-10 h-8 flex items-center justify-center rounded-lg text-xs font-medium flex-shrink-0 cursor-pointer transition-all select-none
     ${active ? "bg-brand-500 text-white" : "text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-800 dark:hover:text-white"}`;

  return (
    <div ref={containerRef} className="relative w-28 flex-shrink-0">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className={`
          w-full flex items-center gap-1.5 px-2.5 py-2.5 rounded-xl border text-sm text-left
          transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500/20
          ${hasError
            ? "border-red-400 bg-red-50/50 dark:bg-red-900/10"
            : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-600 focus:border-brand-500"}
        `}
      >
        <i className="ti ti-clock text-gray-400 flex-shrink-0" style={{ fontSize: 13 }} />
        <span className={`text-xs whitespace-nowrap ${value ? "text-gray-800 dark:text-white" : "text-gray-400 dark:text-gray-500"}`}>
          {formatDisplayTime(value)}
        </span>
      </button>

      {open && (
        <div className="absolute z-[200] top-full mt-1.5 right-0 w-44 h-52 rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-xl overflow-hidden flex" style={{ animation: "dpSlide 0.15s ease both" }}>
          <div ref={hourRef} className="flex-1 overflow-y-auto scrollbar-hide flex flex-col items-center py-2 gap-0.5 border-r border-gray-100 dark:border-gray-800">
            {HOURS.map(h => (<div key={h} className={itemCls(h === selHour)} onClick={() => { setSelHour(h); commit(h, selMinute, selAmpm); }}>{String(h).padStart(2,"0")}</div>))}
          </div>
          <div ref={minuteRef} className="flex-1 overflow-y-auto scrollbar-hide flex flex-col items-center py-2 gap-0.5 border-r border-gray-100 dark:border-gray-800">
            {MINUTES.map(m => (<div key={m} className={itemCls(m === selMinute)} onClick={() => { setSelMinute(m); commit(selHour, m, selAmpm); }}>{String(m).padStart(2,"0")}</div>))}
          </div>
          <div className="flex flex-col items-center justify-center gap-1.5 px-2 flex-shrink-0">
            {(["AM","PM"] as const).map(a => (<div key={a} className={itemCls(a === selAmpm)} onClick={() => { setSelAmpm(a); commit(selHour, selMinute, a); }}>{a}</div>))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── DateTime Row (single line: date-picker + time-picker side by side) ────────
/**
 * FIX: Date and Time are now always on the SAME row using flexbox.
 * DatePicker takes flex-1 (grows), TimePicker is fixed-width (w-28).
 * No stacking — they sit side by side even on narrow containers.
 */
function DateTimeRow({
  label,
  date,
  time,
  onDateChange,
  onTimeChange,
  dateError,
  minDate,
}: {
  label: string;
  date: string;
  time: string;
  onDateChange: (v: string) => void;
  onTimeChange: (v: string) => void;
  dateError?: string;
  minDate?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5 flex-1 min-w-0">
      <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">{label}</p>
      {/* Date + Time always on one line */}
      <div className="flex items-center gap-2">
        <DatePicker value={date} onChange={onDateChange} hasError={!!dateError} minDate={minDate} />
        <TimePicker value={time} onChange={onTimeChange} hasError={!!dateError} />
      </div>
      {dateError && (
        <p className="text-xs text-red-500 flex items-center gap-1">
          <i className="ti ti-alert-circle" style={{ fontSize: 11 }} />
          {dateError}
        </p>
      )}
    </div>
  );
}

// ─── Main Form ─────────────────────────────────────────────────────────────────
interface PromotionFormProps {
  initialData?: Partial<CreatePromotionPayload>;
  onSuccess:    (payload: CreatePromotionPayload) => void;
  onCancel:     () => void;
}

export function PromotionForm({ initialData, onSuccess, onCancel }: PromotionFormProps) {
  const [title,        setTitle]        = useState(initialData?.title      ?? "");
  const [message,      setMessage]      = useState(initialData?.message    ?? "");
  const [channels,     setChannels]     = useState<MarketingChannel[]>(initialData?.channels ?? []);
  const [targetType,   setTargetType]   = useState<"all"|"group"|"individual">(initialData?.targetType ?? "all");
  const [groupIds,     setGroupIds]     = useState<string[]>(initialData?.targetGroupIds ?? []);
  const [custIds,      setCustIds]      = useState<string[]>(initialData?.targetCustomerIds ?? []);
  const [startDate,    setStartDate]    = useState(initialData?.scheduledAt?.split("T")[0] ?? "");
  const [startTime,    setStartTime]    = useState(initialData?.scheduledAt?.split("T")[1]?.slice(0,5) ?? "");
  const [endDate,      setEndDate]      = useState((initialData as any)?.scheduledEnd?.split("T")[0] ?? "");
  const [endTime,      setEndTime]      = useState((initialData as any)?.scheduledEnd?.split("T")[1]?.slice(0,5) ?? "");
  const [recurDays,    setRecurDays]    = useState<string[]>((initialData as any)?.recurringDays ?? []);
  const [imageFile,    setImageFile]    = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>((initialData as any)?.imageUrl ?? null);
  const [isDragging,   setIsDragging]   = useState(false);

  // ── Real-time errors (shown immediately on change) ──────────────────────────
  const [errors,   setErrors]   = useState<Record<string, string>>({});
  // ── Sanitize warnings (XSS/injection detected) ─────────────────────────────
  const [warnings, setWarnings] = useState<Record<string, string>>({});
  // ── Touched tracks whether a field has been interacted with ────────────────
  // We still use this so errors on pristine fields are hidden until first touch,
  // but once touched the error updates LIVE on every keystroke.
  const [touched,  setTouched]  = useState<Record<string, boolean>>({});

  const [showSendConfirm,  setShowSendConfirm]  = useState(false);
  const [showDraftConfirm, setShowDraftConfirm] = useState(false);
  const [isSending,        setIsSending]        = useState(false);
  const [isDrafting,       setIsDrafting]       = useState(false);
  const [toast, setToast] = useState<{ variant: ToastVariant; title: string; message: string } | null>(null);

  const [custSearch, setCustSearch] = useState("");
  const [custPage,   setCustPage]   = useState(1);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const todayStr   = formatDateStr(new Date());
  const endMinDate = startDate || todayStr;

  const filteredCusts = ALL_CUSTOMERS.filter(c => {
    const q = custSearch.toLowerCase();
    return `${c.firstname} ${c.lastname}`.toLowerCase().includes(q) || c.email.toLowerCase().includes(q);
  });
  const custTotalPages = Math.max(1, Math.ceil(filteredCusts.length / CUST_PER_PAGE));
  const pagedCusts     = filteredCusts.slice((custPage - 1) * CUST_PER_PAGE, custPage * CUST_PER_PAGE);

  // ── Helpers ──────────────────────────────────────────────────────────────────
  function setError(field: string, msg: string) {
    setErrors(prev => ({ ...prev, [field]: msg }));
  }
  function clearError(field: string) {
    setErrors(prev => ({ ...prev, [field]: "" }));
  }
  function setWarning(field: string, msg: string) {
    setWarnings(prev => ({ ...prev, [field]: msg }));
  }
  function touch(field: string) {
    setTouched(prev => ({ ...prev, [field]: true }));
  }

  // ── Title handlers ────────────────────────────────────────────────────────
  function handleTitleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value;
    const suspicious = detectSuspiciousInput(raw);
    const sanitized  = normalizeText(raw);
    setTitle(sanitized);
    touch("title");
    setWarning("title", suspicious ? "Unsafe content was detected and removed." : "");
    setError("title", validateTitle(sanitized));
  }
  function handleTitleBlur() {
    const trimmed = title.trim();
    setTitle(trimmed);
    touch("title");
    setError("title", validateTitle(trimmed));
  }

  // ── Message handlers ──────────────────────────────────────────────────────
  function handleMessageChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    const raw = e.target.value;
    const suspicious = detectSuspiciousInput(raw);
    const sanitized  = normalizeText(raw);
    setMessage(sanitized);
    touch("message");
    setWarning("message", suspicious ? "Unsafe content was detected and removed." : "");
    setError("message", validateMessage(sanitized));
  }
  function handleMessageBlur() {
    const trimmed = message.trim();
    setMessage(trimmed);
    touch("message");
    setError("message", validateMessage(trimmed));
  }

  // ── Channel toggle ────────────────────────────────────────────────────────
  function toggleChannel(ch: MarketingChannel) {
    const next = channels.includes(ch) ? channels.filter(c => c !== ch) : [...channels, ch];
    setChannels(next);
    touch("channels");
    setError("channels", next.length === 0 ? "Select at least one channel." : "");
  }

  // ── Group / Customer toggles ──────────────────────────────────────────────
  function toggleGroup(id: string) {
    setGroupIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }
  function toggleCustomer(id: string) {
    setCustIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }
  function toggleAllCustomers(checked: boolean) {
    setCustIds(checked ? ALL_CUSTOMERS.map(c => String(c.id)) : []);
  }
  function toggleDay(day: string) {
    setRecurDays(prev => prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]);
  }

  // ── End-date cross-validation (live) ─────────────────────────────────────
  function validateEndDate(sd: string, st: string, ed: string, et: string): string {
    if (sd && ed) {
      const s  = new Date(`${sd}T${st || "00:00"}`);
      const en = new Date(`${ed}T${et || "00:00"}`);
      if (en <= s) return "End must be after start.";
    }
    return "";
  }

  function handleStartDateChange(v: string) {
    setStartDate(v);
    if (endDate && v && endDate < v) setEndDate("");
    touch("endDate");
    setError("endDate", validateEndDate(v, startTime, endDate, endTime));
  }
  function handleStartTimeChange(v: string) {
    setStartTime(v);
    touch("endDate");
    setError("endDate", validateEndDate(startDate, v, endDate, endTime));
  }
  function handleEndDateChange(v: string) {
    setEndDate(v);
    touch("endDate");
    setError("endDate", validateEndDate(startDate, startTime, v, endTime));
  }
  function handleEndTimeChange(v: string) {
    setEndTime(v);
    touch("endDate");
    setError("endDate", validateEndDate(startDate, startTime, endDate, v));
  }

  // ── Image ─────────────────────────────────────────────────────────────────
  function handleImageFile(file: File) {
    if (!file.type.match(/^image\//)) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = e => setImagePreview(e.target?.result as string);
    reader.readAsDataURL(file);
  }
  function handleDrop(e: React.DragEvent) {
    e.preventDefault(); setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleImageFile(file);
  }

  // ── Final validate (all fields, for submit) ───────────────────────────────
  function validateAll(forDraft = false): Record<string, string> {
    const e: Record<string, string> = {};
    const tErr = validateTitle(title);
    if (tErr) e.title = tErr;
    if (!forDraft) {
      const mErr = validateMessage(message);
      if (mErr) e.message = mErr;
      if (!channels.length) e.channels = "Select at least one channel.";
    } else {
      const mErr = validateMessage(message, false);
      if (mErr) e.message = mErr;
    }
    const edErr = validateEndDate(startDate, startTime, endDate, endTime);
    if (edErr) e.endDate = edErr;
    return e;
  }

  function markAllTouched() {
    setTouched({ title: true, message: true, channels: true, endDate: true });
  }

  function buildPayload(status: "draft"|"sent"): CreatePromotionPayload {
    return {
      title: title.trim(),
      message: message.trim(),
      channels,
      targetType,
      targetGroupIds:    targetType === "group"      ? groupIds : undefined,
      targetCustomerIds: targetType === "individual" ? custIds  : undefined,
      scheduledAt:  startDate ? `${startDate}T${startTime || "00:00"}` : undefined,
      scheduledEnd: endDate   ? `${endDate}T${endTime || "00:00"}`     : undefined,
      recurringDays: recurDays.length ? recurDays : undefined,
      imageUrl: imagePreview ?? undefined,
      status,
    } as CreatePromotionPayload;
  }

  function handleSendClick() {
    setTitle(t => t.trim());
    setMessage(m => m.trim());
    markAllTouched();
    const e = validateAll(false);
    // Sync real-time errors with final validation result
    setErrors(e);
    if (Object.keys(e).length) return;
    setShowSendConfirm(true);
  }

  function handleSendConfirm() {
    setIsSending(true);
    setTimeout(() => {
      setIsSending(false);
      setShowSendConfirm(false);
      setToast({ variant: "success", title: "Promotion sent!", message: `"${title.trim()}" has been broadcast successfully.` });
      onSuccess(buildPayload("sent"));
    }, 1200);
  }

  function handleDraftClick() {
    setTitle(t => t.trim());
    setMessage(m => m.trim());
    markAllTouched();
    const e = validateAll(true);
    setErrors(e);
    if (Object.keys(e).length) return;
    setShowDraftConfirm(true);
  }

  function handleDraftConfirm() {
    setIsDrafting(true);
    setTimeout(() => {
      setIsDrafting(false);
      setShowDraftConfirm(false);
      setToast({ variant: "success", title: "Draft saved", message: `"${title.trim()}" has been saved as a draft.` });
      onSuccess(buildPayload("draft"));
    }, 900);
  }

  // ── Derived: show error only when field is touched ────────────────────────
  const titleError   = touched.title    ? errors.title    : "";
  const messageError = touched.message  ? errors.message  : "";
  const channelError = touched.channels ? errors.channels : "";
  const endDateError = touched.endDate  ? errors.endDate  : "";

  const inputBase =
    "w-full px-3.5 py-2.5 rounded-xl border text-sm text-gray-800 dark:text-white/90 bg-white dark:bg-gray-800 outline-none transition-colors";

  function inputCls(hasErr: boolean) {
    return `${inputBase} ${hasErr
      ? "border-red-400 focus:border-red-400 focus:ring-2 focus:ring-red-400/20"
      : "border-gray-200 dark:border-gray-700 focus:border-brand-500 dark:focus:border-brand-400 focus:ring-2 focus:ring-brand-500/20"}`;
  }

  return (
    <>
      <style>{`.scrollbar-hide::-webkit-scrollbar{display:none}.scrollbar-hide{-ms-overflow-style:none;scrollbar-width:none}`}</style>

      <div className="flex flex-col gap-5">

        {/* ── Title ── */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <FieldLabel>Promotion Title <Req /></FieldLabel>
            <span className={`text-xs tabular-nums ${title.length > TITLE_MAX ? "text-red-500 font-semibold" : "text-gray-400"}`}>
              {title.length}/{TITLE_MAX}
            </span>
          </div>
          <input
            type="text"
            value={title}
            onBlur={handleTitleBlur}
            onChange={handleTitleChange}
            placeholder="e.g. Summer Sale – 50% Off"
            className={inputCls(!!titleError)}
            autoComplete="off"
            spellCheck={false}
            maxLength={TITLE_MAX + 10}
          />
          {titleError && (
            <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
              <i className="ti ti-alert-circle" style={{ fontSize: 11 }} />{titleError}
            </p>
          )}
          <SanitizeWarning message={warnings.title ?? ""} />
        </div>

        {/* ── Message ── */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <FieldLabel>Message <Req /></FieldLabel>
            <span className={`text-xs tabular-nums ${message.length > MESSAGE_MAX ? "text-red-500 font-semibold" : "text-gray-400"}`}>
              {message.length}/{MESSAGE_MAX}
            </span>
          </div>
          <textarea
            rows={4}
            value={message}
            onBlur={handleMessageBlur}
            onChange={handleMessageChange}
            placeholder="Write your promotional message here..."
            className={`${inputCls(!!messageError)} resize-y`}
            maxLength={MESSAGE_MAX + 20}
          />
          {messageError && (
            <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
              <i className="ti ti-alert-circle" style={{ fontSize: 11 }} />{messageError}
            </p>
          )}
          <SanitizeWarning message={warnings.message ?? ""} />
        </div>

        {/* ── Promotional Image ── */}
        <div>
          <FieldLabel optional>Promotional Image</FieldLabel>
          {imagePreview ? (
            <div className="relative rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700">
              <img src={imagePreview} alt="Preview" className="w-full max-h-48 object-cover" />
              <button
                onClick={() => { setImageFile(null); setImagePreview(null); }}
                className="absolute top-2 right-2 w-7 h-7 flex items-center justify-center rounded-lg bg-black/50 text-white hover:bg-black/70 transition-colors"
              >
                <i className="ti ti-x" style={{ fontSize: 13 }} />
              </button>
            </div>
          ) : (
            <div
              onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`flex flex-col items-center justify-center gap-2 py-8 rounded-xl border-2 border-dashed cursor-pointer transition-colors ${
                isDragging
                  ? "border-brand-400 bg-brand-50 dark:bg-brand-500/10"
                  : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                <i className="ti ti-photo text-gray-400" style={{ fontSize: 20 }} />
              </div>
              <div className="text-center px-4">
                <p className="text-sm text-gray-500 dark:text-gray-400">Drop an image or <span className="text-brand-500 dark:text-brand-400 font-medium">browse</span></p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">PNG, JPG, GIF, WEBP · Max 5 MB</p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) handleImageFile(f); }}
              />
            </div>
          )}
        </div>

        {/* ── Channels ── */}
        <div>
          <FieldLabel>Channels <Req /></FieldLabel>
          <div className="flex flex-wrap gap-2">
            {ALL_CHANNELS.map(ch => {
              const active = channels.includes(ch.value);
              return (
                <button
                  key={ch.value}
                  type="button"
                  onClick={() => toggleChannel(ch.value)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium border transition-all ${
                    active
                      ? "border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400 dark:border-brand-500"
                      : channelError
                      ? "border-red-300 dark:border-red-700 text-gray-500 dark:text-gray-400 hover:border-red-400"
                      : "border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600"
                  }`}
                >
                  <i className={`ti ${ch.icon}`} style={{ fontSize: 14 }} />
                  {ch.label}
                </button>
              );
            })}
          </div>
          {channelError && (
            <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
              <i className="ti ti-alert-circle" style={{ fontSize: 11 }} />{channelError}
            </p>
          )}
        </div>

        {/* ── Target Audience ── */}
        <div>
          <FieldLabel>Target Audience <Req /></FieldLabel>
          <div className="flex flex-wrap gap-2 mb-3">
            {(["all","group","individual"] as const).map(v => (
              <button
                key={v}
                type="button"
                onClick={() => setTargetType(v)}
                className={`px-3.5 py-2 rounded-xl text-sm font-medium border transition-all ${
                  targetType === v
                    ? "border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400 dark:border-brand-500"
                    : "border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-gray-300"
                }`}
              >
                {v === "all" ? "All customers" : v === "group" ? "Customer group" : "Individual"}
              </button>
            ))}
          </div>

          {targetType === "group" && (
            <div className="rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
              {CUSTOMER_GROUPS.map((g, i) => (
                <label key={g.id} className={`flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-white/5 transition-colors ${i > 0 ? "border-t border-gray-100 dark:border-gray-800" : ""}`}>
                  <span className="flex items-center gap-2.5 text-sm text-gray-700 dark:text-gray-300">
                    <input type="checkbox" checked={groupIds.includes(g.id)} onChange={() => toggleGroup(g.id)} className="accent-brand-500 w-4 h-4 rounded" />
                    {g.name}
                  </span>
                  <span className="text-xs text-gray-400">{g.count.toLocaleString()}</span>
                </label>
              ))}
            </div>
          )}

          {targetType === "individual" && (
            <div className="rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 px-4 py-2.5 bg-gray-50 dark:bg-gray-800/60 border-b border-gray-200 dark:border-gray-700">
                <label className="flex items-center gap-2 flex-shrink-0 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ALL_CUSTOMERS.length > 0 && ALL_CUSTOMERS.every(c => custIds.includes(String(c.id)))}
                    onChange={e => toggleAllCustomers(e.target.checked)}
                    className="accent-brand-500 w-4 h-4 rounded"
                  />
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400 whitespace-nowrap">Select all</span>
                </label>
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <div className="relative flex-1 min-w-0">
                    <i className="ti ti-search absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 12 }} />
                    <input
                      type="text"
                      placeholder="Search customers…"
                      value={custSearch}
                      onChange={e => { setCustSearch(e.target.value); setCustPage(1); }}
                      className="w-full pl-7 pr-3 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-800 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-brand-500"
                    />
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button type="button" onClick={() => setCustPage(p => Math.max(1, p - 1))} disabled={custPage === 1} className="w-6 h-6 flex items-center justify-center rounded text-gray-400 hover:text-gray-600 disabled:opacity-30 transition-colors"><i className="ti ti-chevron-left" style={{ fontSize: 12 }} /></button>
                    <span className="text-xs text-gray-400 whitespace-nowrap">{custPage}/{custTotalPages}</span>
                    <button type="button" onClick={() => setCustPage(p => Math.min(custTotalPages, p + 1))} disabled={custPage === custTotalPages} className="w-6 h-6 flex items-center justify-center rounded text-gray-400 hover:text-gray-600 disabled:opacity-30 transition-colors"><i className="ti ti-chevron-right" style={{ fontSize: 12 }} /></button>
                  </div>
                </div>
              </div>
              {pagedCusts.length === 0
                ? <div className="px-4 py-6 text-center text-sm text-gray-400">No customers found.</div>
                : pagedCusts.map((c, i) => (
                    <label key={c.id} className={`flex items-center justify-between gap-3 px-4 py-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-white/5 transition-colors ${i > 0 ? "border-t border-gray-100 dark:border-gray-800" : ""}`}>
                      <span className="flex items-center gap-2.5 text-sm text-gray-700 dark:text-gray-300 min-w-0">
                        <input type="checkbox" checked={custIds.includes(String(c.id))} onChange={() => toggleCustomer(String(c.id))} className="accent-brand-500 w-4 h-4 rounded flex-shrink-0" />
                        <span className="truncate">{c.firstname} {c.lastname}</span>
                      </span>
                      <span className="text-xs text-gray-400 dark:text-gray-500 truncate max-w-[140px] sm:max-w-[200px] flex-shrink-0">{c.email}</span>
                    </label>
                  ))
              }
              <div className="px-4 py-2 bg-gray-50 dark:bg-gray-800/40 border-t border-gray-100 dark:border-gray-800 text-xs text-gray-400">
                {custIds.length} of {ALL_CUSTOMERS.length} selected
              </div>
            </div>
          )}
        </div>

        {/* ── Schedule ── */}
        <div>
          <FieldLabel optional>Schedule</FieldLabel>
          <div className="flex flex-col gap-3">

            {/*
              ── Two-column grid: [start block] [arrow] [end block]
              Each block uses DateTimeRow which keeps date + time on ONE line.
            ──────────────────────────────────────────────────────────────── */}
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 items-start">

              {/* Start */}
              <DateTimeRow
                label="Start date & time"
                date={startDate}
                time={startTime}
                minDate={todayStr}
                onDateChange={handleStartDateChange}
                onTimeChange={handleStartTimeChange}
              />

              {/* Arrow separator — vertically centred with the inputs row */}
              <div
                className="hidden sm:flex items-center justify-center self-start mt-[28px]"
                aria-hidden="true"
              >
                <div className="w-7 h-7 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center flex-shrink-0">
                  <i className="ti ti-arrow-right text-gray-400" style={{ fontSize: 13 }} />
                </div>
              </div>

              {/* End */}
              <DateTimeRow
                label="End date & time"
                date={endDate}
                time={endTime}
                minDate={endMinDate}
                onDateChange={handleEndDateChange}
                onTimeChange={handleEndTimeChange}
                dateError={endDateError}
              />
            </div>

            {/* Mobile arrow between stacked blocks */}
            <div className="flex sm:hidden items-center justify-center -my-1" aria-hidden="true">
              <div className="w-7 h-7 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                <i className="ti ti-arrow-down text-gray-400" style={{ fontSize: 13 }} />
              </div>
            </div>

            {/* Repeat days */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Repeat on days</p>
                <span className="text-[10px] font-semibold text-gray-400 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded-full uppercase tracking-wide">Optional</span>
              </div>
              <div className="flex gap-1.5 flex-wrap">
                {WEEKDAYS.map(day => {
                  const active = recurDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(day)}
                      className={`w-11 h-9 rounded-xl text-xs font-semibold border transition-all ${
                        active
                          ? "border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400 dark:border-brand-500"
                          : "border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-gray-300"
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-gray-400 dark:text-gray-500 leading-relaxed mt-1">
                Select days to repeat this promotion weekly. Leave unselected to send every day within the scheduled period.
              </p>
            </div>

            {/* Info note */}
            <div className="flex items-start gap-2 px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700">
              <i className="ti ti-info-circle text-gray-400 flex-shrink-0 mt-0.5" style={{ fontSize: 13 }} />
              <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                <strong className="font-semibold text-gray-600 dark:text-gray-300">No start date?</strong> The promotion sends immediately.{" "}
                <strong className="font-semibold text-gray-600 dark:text-gray-300">No end date?</strong> It runs until manually stopped.{" "}
                <strong className="font-semibold text-gray-600 dark:text-gray-300">Past dates</strong> are not selectable.
              </p>
            </div>
          </div>
        </div>

        {/* ── Required note ── */}
        <p className="text-xs text-gray-400 dark:text-gray-500 -mt-1">
          Fields marked with <span className="text-red-500 font-semibold">*</span> are required.
        </p>

        {/* ── Actions ── */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-gray-100 dark:border-gray-800">
          <button
            type="button"
            onClick={onCancel}
            className="w-full sm:w-auto px-4 py-2.5 text-sm font-medium rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            Cancel
          </button>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <button
              type="button"
              onClick={handleDraftClick}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              <i className="ti ti-file-text" style={{ fontSize: 14 }} />
              Save as draft
            </button>
            <button
              type="button"
              onClick={handleSendClick}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold rounded-xl bg-brand-500 hover:bg-brand-600 text-white transition-colors"
            >
              <i className="ti ti-send" style={{ fontSize: 14 }} />
              Send promotion
            </button>
          </div>
        </div>
      </div>

      {/* ── Send confirmation modal ── */}
      {showSendConfirm && (
        <ConfirmModal
          icon="ti-send"
          iconBg="rgb(239 246 255)"
          iconColor="var(--color-brand-500, #3B82F6)"
          title="Send this promotion?"
          description={
            <>
              <strong className="text-gray-700 dark:text-gray-300">&ldquo;{title}&rdquo;</strong> will be broadcast to{" "}
              {targetType === "all" ? "all customers" : targetType === "group" ? `${groupIds.length} group(s)` : `${custIds.length} individual(s)`}. This action cannot be undone.
            </>
          }
          confirmLabel="Send now"
          confirmBg="var(--color-brand-500, #3B82F6)"
          onClose={() => setShowSendConfirm(false)}
          onConfirm={handleSendConfirm}
          isLoading={isSending}
        />
      )}

      {/* ── Draft confirmation modal ── */}
      {showDraftConfirm && (
        <ConfirmModal
          icon="ti-file-text"
          iconBg="rgb(249 250 251)"
          iconColor="#6B7280"
          title="Save as draft?"
          description={
            <>
              <strong className="text-gray-700 dark:text-gray-300">&ldquo;{title}&rdquo;</strong> will be saved as a draft. You can edit and send it later from your promotions list.
            </>
          }
          confirmLabel="Save draft"
          confirmBg="#6B7280"
          onClose={() => setShowDraftConfirm(false)}
          onConfirm={handleDraftConfirm}
          isLoading={isDrafting}
        />
      )}

      {/* ── Toast ── */}
      {toast && (
        <Toast
          variant={toast.variant}
          title={toast.title}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}
    </>
  );
}