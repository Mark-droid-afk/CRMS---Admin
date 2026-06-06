"use client";

import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import type {
  CampaignChannel,
  CampaignTemplate,
  CampaignRecurrence,
  CampaignFormData,
} from "@/components/campaigns/types";
import { PROMOTION_SCHEDULES } from "@/components/campaigns/constants";
import type { PromotionType } from "@/components/types";

type Step     = 0 | 1 | 2 | 3;
type FormMode = "form" | "confirming" | "success" | "error";
type SendType = "now" | "scheduled" | "recurring";

interface InternalForm {
  template:    CampaignTemplate;
  channels:    CampaignChannel[];
  title:       string;
  subject:     string;
  description: string;
  promotion:   PromotionType | null;
  imageUrl:    string;
  sendType:    SendType;
  days:        string[];
  startDate:   string;
  startTime:   string;
  endDate:     string;
  endTime:     string;
}

interface Props {
  isOpen:    boolean;
  onClose:   () => void;
  onCreate?: (d: CampaignFormData, draft: boolean) => void;
}

const STEP_LABELS = ["Template", "Details", "Schedule", "Review"];

const TEMPLATES: { id: CampaignTemplate; name: string; desc: string }[] = [
  { id: "announcement", name: "Announcement", desc: "Bold header with a clear call-to-action" },
  { id: "promotional",  name: "Promotional",  desc: "Eye-catching offer layout"               },
  { id: "newsletter",   name: "Newsletter",   desc: "Multi-section content layout"            },
  { id: "reminder",     name: "Reminder",     desc: "Simple reminder format"                  },
];

const CHANNELS: { id: CampaignChannel; label: string }[] = [
  { id: "email",  label: "Email"  },
  { id: "in-app", label: "In-App" },
];

const SEND_TYPES: { id: SendType; label: string; desc: string }[] = [
  { id: "now",       label: "Send Now",  desc: "Deliver immediately on launch"       },
  { id: "scheduled", label: "Scheduled", desc: "Set a specific start and end date"   },
  { id: "recurring", label: "Recurring", desc: "Repeat on selected days of the week" },
];

const DAYS       = ["monday","tuesday","wednesday","thursday","friday","saturday","sunday"];
const DAY_LABELS = ["M","T","W","Th","F","Sa","Su"];

const PROMOTIONS: { label: string; value: PromotionType | null }[] = [
  { label: "None",          value: null            },
  { label: "Flash Sales",   value: "Flash Sales"   },
  { label: "Discount",      value: "Discount"      },
  { label: "Free shipping", value: "Free shipping" },
];

const DEFAULT_FORM: InternalForm = {
  template: "announcement", channels: [], title: "", subject: "", description: "",
  promotion: null, imageUrl: "", sendType: "now", days: [],
  startDate: "", startTime: "", endDate: "", endTime: "",
};

function validateField(key: keyof InternalForm, form: InternalForm): string | undefined {
  if (key === "channels"    && form.channels.length === 0) return "Select at least one channel";
  if (key === "title")       { if (!form.title.trim())       return "Title is required";       if (form.title.trim().length < 3)        return "Min 3 chars"; }
  if (key === "subject")     { if (!form.subject.trim())     return "Subject is required";     if (form.subject.trim().length < 5)      return "Min 5 chars"; }
  if (key === "description") { if (!form.description.trim()) return "Description is required"; if (form.description.trim().length < 10) return "Min 10 chars"; }
  if (key === "imageUrl" && form.imageUrl && !/^https?:\/\/.+/.test(form.imageUrl)) return "Must start with http(s)://";
  if (key === "endDate" && form.sendType === "scheduled" && form.endDate && form.startDate && form.endDate < form.startDate) return "Must be on or after start date";
}

function validateStep(step: Step, form: InternalForm) {
  const errs: Partial<Record<keyof InternalForm, string>> = {};
  const fields: (keyof InternalForm)[] =
    step === 0 ? ["channels"] :
    step === 1 ? ["title", "subject", "description", "imageUrl"] :
    step === 2 ? ["endDate"] : [];
  for (const k of fields) { const e = validateField(k, form); if (e) errs[k] = e; }
  return errs;
}

function Portal({ children }: { children: React.ReactNode }) {
  const [m, setM] = React.useState(false);
  React.useEffect(() => { setM(true); return () => setM(false); }, []);
  return m ? createPortal(children, document.body) : null;
}

const ic = (err?: string, extra = "") =>
  `w-full px-3.5 py-2.5 rounded-xl text-sm outline-none transition-all bg-white dark:bg-white/[0.04] text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 ${
    err
      ? "border border-red-400 dark:border-red-500/60 ring-2 ring-red-400/15"
      : "border border-slate-200 dark:border-white/[0.09] focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
  } ${extra}`;

function Label({ children, required, optional }: { children: React.ReactNode; required?: boolean; optional?: boolean }) {
  return (
    <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5">
      {children}
      {required && <span className="text-red-500 font-bold">*</span>}
      {optional && <span className="ml-0.5 text-[9px] font-medium bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded px-1.5 py-0.5 normal-case tracking-normal text-slate-400">Optional</span>}
    </label>
  );
}

function Err({ msg }: { msg?: string }) {
  return msg ? <p className="flex items-center gap-1 text-[11px] text-red-500 mt-1"><span>⚠</span>{msg}</p> : null;
}

function CharCount({ value, max }: { value: string; max: number }) {
  const pct = value.length / max;
  return (
    <p className={`text-right text-[10px] mt-1 tabular-nums ${pct >= 1 ? "text-red-500" : pct >= 0.9 ? "text-amber-500" : "text-slate-400 dark:text-slate-500"}`}>
      {value.length}/{max}
    </p>
  );
}

function SelectInput({ value, onChange, children, disabled }: { value: string; onChange: (v: string) => void; children: React.ReactNode; disabled?: boolean }) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        disabled={disabled}
        style={{ colorScheme: "normal" }}
        className={ic() + ` appearance-none pr-8 cursor-pointer [&>option]:bg-white [&>option]:dark:bg-[#1a2233] [&>option]:text-slate-800 [&>option]:dark:text-slate-200 ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
      >
        {children}
      </select>
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs">▾</span>
    </div>
  );
}

/* ─── Calendar Picker ─────────────────────────────────────────────────────── */

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const SHORT_MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

interface CalendarPickerProps {
  value: string;        // "YYYY-MM-DD"
  onChange: (v: string) => void;
  minDate?: string;
  maxDate?: string;
  disabled?: boolean;
  placeholder?: string;
  error?: string;
  onBlur?: () => void;
}

function CalendarPicker({ value, onChange, minDate, maxDate, disabled, placeholder, error, onBlur }: CalendarPickerProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Parse the current value or default to today's month
  const parsed = value ? new Date(value + "T00:00:00") : null;
  const [viewYear,  setViewYear]  = useState(parsed?.getFullYear()  ?? new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState(parsed?.getMonth()     ?? new Date().getMonth());

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        onBlur?.();
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open, onBlur]);

  // Days grid
  const firstDay  = new Date(viewYear, viewMonth, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  function toISO(y: number, m: number, d: number) {
    return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }

  function selectDay(d: number) {
    const iso = toISO(viewYear, viewMonth, d);
    onChange(iso);
    setOpen(false);
    onBlur?.();
  }

  function isDisabled(d: number) {
    const iso = toISO(viewYear, viewMonth, d);
    if (minDate && iso < minDate) return true;
    if (maxDate && iso > maxDate) return true;
    return false;
  }

  function prevMonth() {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  }
  function nextMonth() {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  }

  const displayValue = parsed
    ? `${SHORT_MONTHS[parsed.getMonth()]} ${parsed.getDate()}, ${parsed.getFullYear()}`
    : "";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen(o => !o)}
        className={`${ic(error)} flex items-center justify-between text-left ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
      >
        <span className={displayValue ? "text-slate-800 dark:text-slate-200" : "text-slate-400 dark:text-slate-600"}>
          {displayValue || placeholder || "Pick a date"}
        </span>
        <span className="text-slate-400 text-sm ml-2 shrink-0">📅</span>
      </button>

      {open && (
        <div className="absolute z-[200000] top-full mt-1.5 left-0 bg-white dark:bg-[#1a2233] rounded-xl border border-slate-200 dark:border-white/[0.1] shadow-2xl p-3 w-64">
          {/* Header */}
          <div className="flex items-center justify-between mb-2">
            <button type="button" onClick={prevMonth} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 text-xs transition-colors cursor-pointer">‹</button>
            <p className="text-[12px] font-semibold text-slate-700 dark:text-slate-200">{MONTHS[viewMonth]} {viewYear}</p>
            <button type="button" onClick={nextMonth} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 text-xs transition-colors cursor-pointer">›</button>
          </div>

          {/* Day-of-week headers */}
          <div className="grid grid-cols-7 mb-1">
            {["Su","Mo","Tu","We","Th","Fr","Sa"].map(d => (
              <div key={d} className="text-center text-[9px] font-bold text-slate-400 dark:text-slate-600 py-1">{d}</div>
            ))}
          </div>

          {/* Cells */}
          <div className="grid grid-cols-7 gap-0.5">
            {cells.map((d, i) => {
              if (!d) return <div key={`e-${i}`} />;
              const iso      = toISO(viewYear, viewMonth, d);
              const selected = iso === value;
              const dis      = isDisabled(d);
              return (
                <button
                  key={iso}
                  type="button"
                  disabled={dis}
                  onClick={() => selectDay(d)}
                  className={`h-7 w-full rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
                    selected
                      ? "bg-blue-600 text-white font-bold"
                      : dis
                      ? "text-slate-300 dark:text-slate-700 cursor-not-allowed"
                      : "text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:hover:text-blue-400"
                  }`}
                >
                  {d}
                </button>
              );
            })}
          </div>

          {/* Clear */}
          {value && (
            <button
              type="button"
              onClick={() => { onChange(""); setOpen(false); onBlur?.(); }}
              className="mt-2 w-full text-center text-[10px] text-slate-400 hover:text-red-500 transition-colors cursor-pointer py-1"
            >
              Clear date
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ─── Time Picker ─────────────────────────────────────────────────────────── */

interface TimePickerProps {
  value: string;       // "HH:MM"
  onChange: (v: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

function TimePicker({ value, onChange, disabled, placeholder }: TimePickerProps) {
  const [open, setOpen]   = useState(false);
  const ref               = useRef<HTMLDivElement>(null);
  const [hour, setHour]   = useState<number>(() => value ? parseInt(value.split(":")[0]) : 9);
  const [minute, setMin]  = useState<number>(() => value ? parseInt(value.split(":")[1]) : 0);
  const [ampm, setAmPm]   = useState<"AM"|"PM">(() => {
    if (!value) return "AM";
    return parseInt(value.split(":")[0]) >= 12 ? "PM" : "AM";
  });

  useEffect(() => {
    if (!open) return;
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  function apply(h: number, m: number, ap: "AM"|"PM") {
    let h24 = h % 12;
    if (ap === "PM") h24 += 12;
    const iso = `${String(h24).padStart(2,"0")}:${String(m).padStart(2,"0")}`;
    onChange(iso);
  }

  function changeHour(h: number) { setHour(h); apply(h, minute, ampm); }
  function changeMin(m: number)  { setMin(m);  apply(hour, m, ampm);   }
  function changeAp(ap: "AM"|"PM") { setAmPm(ap); apply(hour, minute, ap); }

  const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
  const displayValue = value
    ? `${String(displayHour).padStart(2,"0")}:${String(minute).padStart(2,"0")} ${ampm}`
    : "";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen(o => !o)}
        className={`${ic()} flex items-center justify-between text-left ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
      >
        <span className={displayValue ? "text-slate-800 dark:text-slate-200" : "text-slate-400 dark:text-slate-600"}>
          {displayValue || placeholder || "Pick a time"}
        </span>
        <span className="text-slate-400 text-sm ml-2 shrink-0">🕐</span>
      </button>

      {open && (
        <div className="absolute z-[200000] top-full mt-1.5 left-0 bg-white dark:bg-[#1a2233] rounded-xl border border-slate-200 dark:border-white/[0.1] shadow-2xl p-4 w-56">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Select time</p>

          {/* Hour + Minute + AM/PM */}
          <div className="flex items-center gap-2">
            {/* Hours */}
            <div className="flex-1">
              <p className="text-[9px] text-slate-400 text-center mb-1">Hour</p>
              <div className="h-28 overflow-y-auto rounded-lg border border-slate-100 dark:border-white/[0.07]">
                {Array.from({ length: 12 }, (_, i) => i + 1).map(h => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => changeHour(ampm === "PM" ? (h === 12 ? 12 : h + 12) : (h === 12 ? 0 : h))}
                    className={`w-full py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      displayHour === h
                        ? "bg-blue-600 text-white"
                        : "text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                    }`}
                  >
                    {String(h).padStart(2,"0")}
                  </button>
                ))}
              </div>
            </div>

            <span className="text-slate-400 font-bold text-lg">:</span>

            {/* Minutes */}
            <div className="flex-1">
              <p className="text-[9px] text-slate-400 text-center mb-1">Min</p>
              <div className="h-28 overflow-y-auto rounded-lg border border-slate-100 dark:border-white/[0.07]">
                {[0, 15, 30, 45].map(m => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => changeMin(m)}
                    className={`w-full py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      minute === m
                        ? "bg-blue-600 text-white"
                        : "text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                    }`}
                  >
                    {String(m).padStart(2,"0")}
                  </button>
                ))}
              </div>
            </div>

            {/* AM/PM */}
            <div className="flex flex-col gap-1">
              {(["AM","PM"] as const).map(ap => (
                <button
                  key={ap}
                  type="button"
                  onClick={() => changeAp(ap)}
                  className={`px-2 py-2 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                    ampm === ap
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 dark:bg-white/[0.06] text-slate-500 hover:bg-slate-200 dark:hover:bg-white/10"
                  }`}
                >
                  {ap}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setOpen(false)}
            className="mt-3 w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Set time
          </button>
        </div>
      )}
    </div>
  );
}

/* ─── Date + Time pair ────────────────────────────────────────────────────── */

function DateTimePair({
  dateVal, timeVal, onDate, onTime, dateErr, onBlurDate, disabled, minDate,
}: {
  dateVal: string; timeVal: string;
  onDate: (v: string) => void; onTime: (v: string) => void;
  dateErr?: string; onBlurDate?: () => void; disabled?: boolean; minDate?: string;
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <div>
        <CalendarPicker
          value={dateVal}
          onChange={onDate}
          minDate={minDate}
          disabled={disabled}
          placeholder="Pick a date"
          error={dateErr}
          onBlur={onBlurDate}
        />
        <Err msg={dateErr} />
      </div>
      <TimePicker
        value={timeVal}
        onChange={onTime}
        disabled={disabled}
        placeholder="Pick a time"
      />
    </div>
  );
}

/* ─── Confirm Panel ───────────────────────────────────────────────────────── */

function ConfirmPanel({
  title, asDraft, onConfirm, onCancel,
}: {
  title: string; asDraft: boolean; onConfirm: () => void; onCancel: () => void;
}) {
  return (
    <Portal>
      <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onCancel} />
        <div className="relative w-full max-w-sm bg-white dark:bg-[#0f1623] rounded-2xl border border-slate-200 dark:border-white/[0.07] shadow-2xl p-7 flex flex-col items-center gap-5 text-center">
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl ${asDraft ? "bg-slate-100 dark:bg-white/[0.07]" : "bg-blue-50 dark:bg-blue-500/10"}`}>
            {asDraft ? "📋" : "🚀"}
          </div>
          <div>
            <p className="text-[15px] font-semibold text-slate-800 dark:text-slate-100 mb-1.5">
              {asDraft ? "Save as draft?" : "Launch campaign?"}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {asDraft
                ? <><strong className="text-slate-700 dark:text-slate-200">"{title}"</strong> will be saved as a draft. You can launch it later from the Drafts tab.</>
                : <>You're about to launch <strong className="text-slate-700 dark:text-slate-200">"{title}"</strong>. This will make the campaign active immediately.</>}
            </p>
          </div>
          <div className="flex gap-2.5 w-full">
            <button onClick={onCancel} className="flex-1 py-2.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-white/[0.06] border border-slate-200 dark:border-white/[0.09] text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-white/10 transition-colors cursor-pointer">Go back</button>
            <button onClick={onConfirm} className={`flex-1 py-2.5 rounded-xl text-xs font-semibold text-white transition-colors cursor-pointer shadow-lg ${asDraft ? "bg-slate-700 hover:bg-slate-600 shadow-slate-500/20" : "bg-blue-600 hover:bg-blue-500 shadow-blue-500/25"}`}>
              {asDraft ? "Save draft" : "Yes, launch"}
            </button>
          </div>
        </div>
      </div>
    </Portal>
  );
}

/* ─── Result Panel ────────────────────────────────────────────────────────── */

function ResultPanel({
  mode, title, asDraft, onClose, onRetry,
}: {
  mode: "success" | "error"; title: string; asDraft: boolean; onClose: () => void; onRetry: () => void;
}) {
  const ok = mode === "success";
  return (
    <Portal>
      <div className="fixed inset-0 z-[100001] flex items-center justify-center p-4">
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={ok ? onClose : undefined} />
        <div className="relative w-full max-w-sm bg-white dark:bg-[#0f1623] rounded-2xl border border-slate-200 dark:border-white/[0.07] shadow-2xl p-7 flex flex-col items-center gap-5 text-center">
          <div
            className={`w-16 h-16 rounded-2xl flex items-center justify-center text-3xl ${ok ? "bg-green-50 dark:bg-green-500/10" : "bg-red-50 dark:bg-red-500/10"}`}
            style={{ animation: "popIn 0.35s cubic-bezier(0.34,1.56,0.64,1) both" }}
          >
            {ok ? "✅" : "❌"}
          </div>
          <div>
            <p className="text-[15px] font-semibold text-slate-800 dark:text-slate-100 mb-1.5">
              {ok ? (asDraft ? "Draft saved!" : "Campaign launched!") : "Something went wrong"}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {ok
                ? (asDraft
                    ? <><strong className="text-slate-700 dark:text-slate-200">"{title}"</strong> has been saved to your drafts.</>
                    : <><strong className="text-slate-700 dark:text-slate-200">"{title}"</strong> is now live and will be delivered to recipients.</>)
                : "We couldn't process your campaign. Please check your details and try again."}
            </p>
          </div>
          {ok && (
            <div className={`w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-medium ${asDraft ? "bg-slate-100 dark:bg-white/[0.05] text-slate-500 dark:text-slate-400" : "bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400"}`}>
              <span>{asDraft ? "📋" : "🟢"}</span>
              <span>{asDraft ? "Saved to Drafts" : "Status: Active"}</span>
            </div>
          )}
          {!ok && (
            <div className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-medium bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400">
              <span>⚠</span>
              <span>Error code: CAMPAIGN_CREATE_FAILED</span>
            </div>
          )}
          <div className="flex gap-2.5 w-full">
            {!ok && (
              <button onClick={onRetry} className="flex-1 py-2.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-white/[0.06] border border-slate-200 dark:border-white/[0.09] text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-white/10 transition-colors cursor-pointer">Try again</button>
            )}
            <button onClick={onClose} className={`flex-1 py-2.5 rounded-xl text-xs font-semibold text-white transition-colors cursor-pointer shadow-lg ${ok ? "bg-blue-600 hover:bg-blue-500 shadow-blue-500/25" : "bg-red-600 hover:bg-red-500 shadow-red-500/20"}`}>
              {ok ? "Done" : "Dismiss"}
            </button>
          </div>
        </div>
      </div>
      <style>{`@keyframes popIn { from { opacity:0; transform:scale(0.7); } to { opacity:1; transform:scale(1); } }`}</style>
    </Portal>
  );
}

/* ─── Main form ───────────────────────────────────────────────────────────── */

export default function CampaignForm({ isOpen, onClose, onCreate }: Props) {
  const [step,      setStep]      = useState<Step>(0);
  const [mode,      setMode]      = useState<FormMode>("form");
  const [asDraft,   setAsDraft]   = useState(false);
  const [form,      setFormState] = useState<InternalForm>(DEFAULT_FORM);
  const [touched,   setTouched]   = useState<Partial<Record<keyof InternalForm, boolean>>>({});
  const [errors,    setErrors]    = useState<Partial<Record<keyof InternalForm, string>>>({});

  if (!isOpen) return null;

  const promoSchedule = form.promotion ? PROMOTION_SCHEDULES.find(p => p.type === form.promotion) ?? null : null;
  const datesLocked   = !!promoSchedule && form.sendType !== "now";

  function set<K extends keyof InternalForm>(key: K, val: InternalForm[K]) {
    const next = { ...form, [key]: val };
    if (key === "promotion") {
      if (val !== null) {
        const sched = PROMOTION_SCHEDULES.find(p => p.type === val);
        if (sched) { next.startDate = sched.startDate; next.endDate = sched.endDate; }
        if (next.sendType === "now") next.sendType = "scheduled";
      } else { next.startDate = ""; next.endDate = ""; }
    }
    if (key === "sendType") {
      if (val === "now")       { next.days = []; next.startDate = ""; next.endDate = ""; }
      if (val === "scheduled") { next.days = []; }
      if (val === "recurring") { next.startDate = ""; next.endDate = ""; }
      if (val !== "now" && next.promotion) {
        const sched = PROMOTION_SCHEDULES.find(p => p.type === next.promotion);
        if (sched) { next.startDate = sched.startDate; next.endDate = sched.endDate; }
      }
    }
    setFormState(next);
    setTouched(p => ({ ...p, [key]: true }));
    setErrors(p => ({ ...p, [key]: validateField(key, next) }));
  }

  function toggleChannel(ch: CampaignChannel) {
    set("channels", form.channels.includes(ch) ? form.channels.filter(c => c !== ch) : [...form.channels, ch]);
  }

  function touch(key: keyof InternalForm) {
    if (touched[key]) return;
    setTouched(p => ({ ...p, [key]: true }));
    setErrors(p => ({ ...p, [key]: validateField(key, form) }));
  }

  const ve = (k: keyof InternalForm) => touched[k] ? errors[k] : undefined;

  function goNext() {
    const errs = validateStep(step, form);
    const t    = { ...touched };
    if (step === 0) t.channels = true;
    if (step === 1) (["title","subject","description"] as (keyof InternalForm)[]).forEach(k => t[k] = true);
    if (step === 2) t.endDate = true;
    for (const k of Object.keys(errs) as (keyof InternalForm)[]) t[k] = true;
    setTouched(t); setErrors(p => ({ ...p, ...errs }));
    if (Object.keys(errs).length) return;
    setStep(s => (s + 1) as Step);
  }

  function goBack() { if (step === 0) { handleClose(); return; } setStep(s => (s - 1) as Step); }

  function handleClose() {
    onClose();
    setTimeout(() => {
      setStep(0); setMode("form"); setFormState(DEFAULT_FORM); setErrors({}); setTouched({});
    }, 200);
  }

  function requestLaunch(draft: boolean) {
    setAsDraft(draft);
    setMode("confirming");
  }

  function confirmLaunch() {
    try {
      let recurrence: CampaignRecurrence = "once";
      if (form.sendType === "scheduled") recurrence = "scheduled";
      if (form.sendType === "recurring") recurrence = "recurring";

      const payload: CampaignFormData = {
        title:         form.title.trim(),
        subject:       form.subject.trim(),
        description:   form.description.trim(),
        channels:      form.channels,
        template:      form.template,
        recurrence,
        recurringDays: form.sendType === "recurring" ? form.days : undefined,
        promotion:     form.promotion ?? undefined,
        imageUrl:      form.imageUrl.trim() || undefined,
        startDate:     form.startDate,
        endDate:       form.endDate,
      };
      // Call onCreate — this saves to state in the parent
      onCreate?.(payload, asDraft);
      // Immediately show success; do NOT close the modal yet
      setMode("success");
    } catch {
      setMode("error");
    }
  }

  const toggleDay = (v: string) =>
    set("days", form.days.includes(v) ? form.days.filter(d => d !== v) : [...form.days, v]);

  const cardActive   = "border-blue-500 bg-blue-50 dark:bg-blue-900/20";
  const cardInactive = "border-slate-200 dark:border-white/[0.08] bg-white dark:bg-white/[0.02] hover:border-slate-300 dark:hover:border-white/20";

  const sendTypeLabel = SEND_TYPES.find(s => s.id === form.sendType)?.label ?? form.sendType;
  const startLabel    = form.startDate ? `${form.startDate}${form.startTime ? " " + form.startTime : ""}` : "Immediately";
  const endLabel      = form.endDate   ? `${form.endDate}${form.endTime ? " " + form.endTime : ""}` : "No expiry";

  const confirmRows = [
    { label: "Template",  value: TEMPLATES.find(t => t.id === form.template)?.name },
    { label: "Channels",  value: form.channels.length ? form.channels.join(" + ") : "—" },
    { label: "Title",     value: form.title },
    { label: "Subject",   value: form.subject },
    { label: "Send type", value: sendTypeLabel },
    ...(form.sendType === "recurring" ? [{ label: "Send days", value: form.days.length ? form.days.join(", ") : "All days" }] : []),
    ...(form.sendType !== "now" ? [{ label: "Starts", value: startLabel }, { label: "Ends", value: endLabel }] : []),
    ...(form.promotion ? [{ label: "Promotion", value: form.promotion }] : []),
  ];

  return (
    <>
      <Portal>
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={handleClose} />
          <div className="relative w-full max-w-[660px] max-h-[90vh] bg-white dark:bg-[#0f1623] rounded-2xl border border-slate-200 dark:border-white/[0.07] shadow-2xl flex flex-col overflow-hidden">

            {/* Header */}
            <div className="flex items-start justify-between px-6 pt-5 pb-4 border-b border-slate-100 dark:border-white/[0.06]">
              <div>
                <p className="text-[15px] font-semibold text-slate-800 dark:text-slate-100">Create campaign</p>
                <p className="text-[11px] text-slate-500 uppercase tracking-widest mt-0.5">Step {step + 1} of 4 — {STEP_LABELS[step]}</p>
                <p className="text-[10px] text-slate-400 mt-2">Fields marked <span className="text-red-500 font-bold">*</span> are required.</p>
              </div>
              <button onClick={handleClose} className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.04] text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 text-xs transition-colors cursor-pointer">✕</button>
            </div>

            {/* Progress */}
            <div className="px-6 pt-3.5 pb-2">
              <div className="flex gap-1">
                {[0,1,2,3].map(i => (
                  <div key={i} className={`flex-1 h-[3px] rounded-full transition-all duration-300 ${i <= step ? "bg-blue-500" : "bg-slate-200 dark:bg-white/[0.07]"}`} />
                ))}
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-5">

              {/* Step 0 */}
              {step === 0 && <>
                <div>
                  <Label>Template</Label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {TEMPLATES.map(t => (
                      <button key={t.id} onClick={() => set("template", t.id)}
                        className={`text-left p-3.5 rounded-xl border-[1.5px] transition-all cursor-pointer ${form.template === t.id ? cardActive : cardInactive}`}>
                        <p className={`text-[13px] font-semibold mb-1 ${form.template === t.id ? "text-blue-600 dark:text-blue-400" : "text-slate-700 dark:text-slate-300"}`}>{t.name}</p>
                        <p className="text-[11px] text-slate-500 leading-relaxed">{t.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <Label required>Channel</Label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {CHANNELS.map(ch => {
                      const selected = form.channels.includes(ch.id);
                      return (
                        <button key={ch.id} onClick={() => toggleChannel(ch.id)}
                          className={`relative py-3 rounded-xl border-[1.5px] font-semibold text-[13px] transition-all cursor-pointer ${selected ? cardActive + " text-blue-600 dark:text-blue-400" : cardInactive + " text-slate-600 dark:text-slate-400"}`}>
                          {ch.label}
                          {selected && <span className="absolute top-2 right-2 w-4 h-4 rounded-full bg-blue-500 text-white text-[9px] flex items-center justify-center font-bold">✓</span>}
                        </button>
                      );
                    })}
                  </div>
                  <Err msg={ve("channels")} />
                  {form.channels.length === 2 && <p className="text-[11px] text-blue-500 dark:text-blue-400 mt-1.5">Both channels selected — campaign will be sent via Email and In-App.</p>}
                </div>
              </>}

              {/* Step 1 */}
              {step === 1 && <>
                <div>
                  <Label required>Campaign title</Label>
                  <input className={ic(ve("title"))} value={form.title} maxLength={80}
                    onChange={e => set("title", e.target.value.slice(0,80))} onBlur={() => touch("title")} placeholder="e.g. Summer Flash Sale" />
                  <Err msg={ve("title")} /><CharCount value={form.title} max={80} />
                </div>
                <div>
                  <Label required>Subject line</Label>
                  <input className={ic(ve("subject"))} value={form.subject} maxLength={120}
                    onChange={e => set("subject", e.target.value.slice(0,120))} onBlur={() => touch("subject")} placeholder="Email subject line…" />
                  <Err msg={ve("subject")} /><CharCount value={form.subject} max={120} />
                </div>
                <div>
                  <Label required>Description</Label>
                  <textarea className={ic(ve("description"), "resize-none")} rows={3} value={form.description} maxLength={500}
                    onChange={e => set("description", e.target.value.slice(0,500))} onBlur={() => touch("description")} placeholder="Describe this campaign…" />
                  <Err msg={ve("description")} /><CharCount value={form.description} max={500} />
                </div>
                <div>
                  <Label optional>Promotion</Label>
                  <SelectInput value={form.promotion ?? ""} onChange={v => set("promotion", v === "" ? null : v as PromotionType)}>
                    {PROMOTIONS.map(p => <option key={String(p.value)} value={p.value ?? ""}>{p.label}</option>)}
                  </SelectInput>
                  {promoSchedule && (
                    <p className="text-[11px] text-blue-500 dark:text-blue-400 mt-1.5">
                      🔒 Schedule locked to <strong>{form.promotion}</strong>: {promoSchedule.startDate} → {promoSchedule.endDate}
                    </p>
                  )}
                </div>
                <div>
                  <Label optional>Image URL</Label>
                  <input className={ic(ve("imageUrl"))} type="url" value={form.imageUrl}
                    onChange={e => set("imageUrl", e.target.value)} onBlur={() => touch("imageUrl")} placeholder="https://…" />
                  <Err msg={ve("imageUrl")} />
                </div>
              </>}

              {/* Step 2 */}
              {step === 2 && <>
                <div>
                  <Label>Send type</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {SEND_TYPES.map(st => (
                      <button key={st.id} onClick={() => set("sendType", st.id)}
                        className={`text-left p-3 rounded-xl border-[1.5px] transition-all cursor-pointer ${form.sendType === st.id ? cardActive : cardInactive}`}>
                        <p className={`text-[12px] font-semibold mb-0.5 ${form.sendType === st.id ? "text-blue-600 dark:text-blue-400" : "text-slate-700 dark:text-slate-300"}`}>{st.label}</p>
                        <p className="text-[10px] text-slate-500 leading-relaxed">{st.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {form.sendType === "recurring" && (
                  <div>
                    <Label>Send days</Label>
                    <div className="flex gap-1.5">
                      {DAYS.map((d, i) => (
                        <button key={d} onClick={() => toggleDay(d)}
                          className={`flex-1 h-9 rounded-lg text-[10px] font-bold border-[1.5px] transition-all cursor-pointer ${
                            form.days.includes(d)
                              ? "border-blue-500 bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400"
                              : "border-slate-200 dark:border-white/[0.07] bg-white dark:bg-white/[0.02] text-slate-500 hover:border-slate-300 dark:hover:border-white/20"
                          }`}>{DAY_LABELS[i]}</button>
                      ))}
                    </div>
                    <p className="text-[10px] text-slate-400 dark:text-slate-600 mt-1.5">Leave unselected to send on all days</p>
                  </div>
                )}

                {form.sendType !== "now" && (
                  <>
                    <div>
                      <Label optional>Start</Label>
                      {datesLocked
                        ? <p className="text-[11px] text-blue-500 dark:text-blue-400 mb-2">🔒 Locked to {form.promotion} schedule</p>
                        : <p className="text-[10px] text-slate-400 dark:text-slate-500 -mt-1 mb-2">Leave blank to start immediately</p>}
                      <DateTimePair
                        dateVal={form.startDate} timeVal={form.startTime}
                        onDate={v => set("startDate", v)} onTime={v => set("startTime", v)}
                        disabled={datesLocked}
                      />
                    </div>
                    <div>
                      <Label optional>End</Label>
                      {datesLocked
                        ? <p className="text-[11px] text-blue-500 dark:text-blue-400 mb-2">🔒 Locked to {form.promotion} schedule</p>
                        : <p className="text-[10px] text-slate-400 dark:text-slate-500 -mt-1 mb-2">Leave blank for no expiry</p>}
                      <DateTimePair
                        dateVal={form.endDate} timeVal={form.endTime}
                        onDate={v => set("endDate", v)} onTime={v => set("endTime", v)}
                        dateErr={ve("endDate")} onBlurDate={() => touch("endDate")}
                        disabled={datesLocked}
                        minDate={form.startDate || undefined}
                      />
                    </div>
                  </>
                )}

                {form.sendType === "now" && (
                  <p className="text-[12px] text-slate-500 dark:text-slate-600 text-center py-4">Campaign will be delivered immediately upon launch.</p>
                )}
              </>}

              {/* Step 3 — Review */}
              {step === 3 && <>
                <div className="bg-blue-50 dark:bg-blue-500/[0.05] border border-blue-200 dark:border-blue-500/[0.12] rounded-xl overflow-hidden">
                  {confirmRows.map((row, i) => (
                    <div key={i} className={`flex justify-between items-start px-4 py-2.5 gap-3 ${i < confirmRows.length - 1 ? "border-b border-blue-100 dark:border-white/[0.04]" : ""}`}>
                      <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider shrink-0">{row.label}</span>
                      <span className="text-xs text-slate-700 dark:text-slate-300 text-right break-words capitalize">{row.value || "—"}</span>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-slate-400 dark:text-slate-600 text-center">Review the details above before launching.</p>
              </>}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 dark:border-white/[0.05]">
              <button onClick={goBack} className="text-xs font-medium text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors px-1 py-2 bg-transparent border-none cursor-pointer">
                {step === 0 ? "Cancel" : "← Back"}
              </button>
              <div className="flex gap-2">
                {step < 3
                  ? <button onClick={goNext} className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-colors shadow-lg shadow-blue-500/25 border-none cursor-pointer">Continue →</button>
                  : <>
                      <button onClick={() => requestLaunch(true)}  className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/[0.09] text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-white/10 transition-colors cursor-pointer">Save draft</button>
                      <button onClick={() => requestLaunch(false)} className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-colors shadow-lg shadow-blue-500/25 border-none cursor-pointer">Launch</button>
                    </>
                }
              </div>
            </div>
          </div>
        </div>
      </Portal>

      {mode === "confirming" && (
        <ConfirmPanel title={form.title} asDraft={asDraft} onConfirm={confirmLaunch} onCancel={() => setMode("form")} />
      )}

      {(mode === "success" || mode === "error") && (
        <ResultPanel mode={mode} title={form.title} asDraft={asDraft} onClose={handleClose} onRetry={() => setMode("form")} />
      )}
    </>
  );
}