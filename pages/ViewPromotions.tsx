"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { PromotionForm } from "@/components/PromotionForm";
import { StatusBadge } from "@/components/StatusBadge";
import { ChannelBadge } from "@/components/ChannelBadge";
import { CUSTOMER_GROUPS, ALL_CUSTOMERS } from "@/components/data";
import type { Campaign, Promotion, MarketingChannel, CreatePromotionPayload } from "@/components/types";

type Tab = "campaigns" | "drafts" | "history";

// ─── Sanitization utilities ───────────────────────────────────────────────────

function sanitizeText(raw: string): string {
  return raw
    .replace(/\0/g, "")
    .replace(/<[^>]*>/g, "")
    .replace(/  +/g, " ")
    .replace(/</g, "\u003C")
    .replace(/>/g, "\u003E");
}
function cleanField(value: string): string {
  return sanitizeText(value).trim();
}
function detectSuspiciousInput(raw: string): boolean {
  const patterns = [
    /<script/i, /javascript:/i, /on\w+\s*=/i,
    /data:\s*text\/html/i, /vbscript:/i, /expression\s*\(/i,
  ];
  return patterns.some((p) => p.test(raw));
}
function normalizeText(value: string): string {
  return sanitizeText(value).replace(/^ +/, "").replace(/ {2,}/g, " ");
}

// ─── Field limits ──────────────────────────────────────────────────────────────
const LIMITS = {
  campaignName:        { min: 3,  max: 80  },
  campaignDescription: { min: 0,  max: 300 },
  promoTitle:          { min: 3,  max: 100 },
  promoMessage:        { min: 10, max: 280 },
};

// ─── Validation helpers ───────────────────────────────────────────────────────
function validateCampaignName(value: string): string {
  const v = value.trim();
  if (!v) return "Campaign name is required.";
  if (v.length < LIMITS.campaignName.min)
    return `Campaign name must be at least ${LIMITS.campaignName.min} characters.`;
  if (v.length > LIMITS.campaignName.max)
    return `Campaign name must be ${LIMITS.campaignName.max} characters or fewer.`;
  return "";
}
function validateCampaignDesc(value: string): string {
  if (value.trim().length > LIMITS.campaignDescription.max)
    return `Description must be ${LIMITS.campaignDescription.max} characters or fewer.`;
  return "";
}

// ─── Seed Data ────────────────────────────────────────────────────────────────
const SEED_CAMPAIGNS: Campaign[] = [
  {
    id: "camp-001",
    name: "Summer Sale 2026",
    description: "End-of-season clearance with up to 50% off selected items.",
    createdAt: "2026-05-28T10:00:00Z",
    createdBy: "Marketing Staff",
    promotions: [
      {
        id: "promo-001a", campaignId: "camp-001",
        title: "Summer Sale – Up to 50% Off!",
        message: "Beat the heat with our biggest summer sale yet! Shop now and enjoy up to 50% off on selected items.",
        channels: ["in-app", "email"], targetType: "all",
        status: "sent", isRecurring: true,
        sentAt: "2026-06-01T09:00:00Z", createdAt: "2026-05-28T10:00:00Z",
        createdBy: "Marketing Staff", recipientCount: 1646,
      },
      {
        id: "promo-001b", campaignId: "camp-001",
        title: "Summer Sale – Flash Deal: Ube Halaya",
        message: "24-hour flash deal! Get Ube Halaya Classic tubs at 40% off. Limited stocks only.",
        channels: ["in-app"], targetType: "group", targetGroupIds: ["vip", "retail"],
        status: "sent",
        scheduledAt: "2026-06-01T08:00:00Z", scheduledEnd: "2026-06-01T20:00:00Z",
        sentAt: "2026-06-01T08:00:00Z", createdAt: "2026-05-28T11:00:00Z",
        createdBy: "Marketing Staff", recipientCount: 1036,
      },
    ],
  },
  {
    id: "camp-002",
    name: "VIP Loyalty Program",
    description: "Exclusive perks and early access for VIP customers.",
    createdAt: "2026-05-14T14:00:00Z",
    createdBy: "Marketing Staff",
    promotions: [
      {
        id: "promo-002a", campaignId: "camp-002",
        title: "Exclusive VIP Early Access",
        message: "You're one of our valued VIP customers! Enjoy early access to our new collection. Use code VIP20.",
        channels: ["email"], targetType: "group", targetGroupIds: ["vip"],
        status: "sent", isRecurring: true,
        sentAt: "2026-05-15T08:00:00Z", createdAt: "2026-05-14T14:00:00Z",
        createdBy: "Marketing Staff", recipientCount: 142,
      },
      {
        id: "promo-002b", campaignId: "camp-002",
        title: "VIP Birthday Month Treat",
        message: "Celebrating your birthday this month? Enjoy a free jar of Ube Halaya on us — our gift to you!",
        channels: ["email", "in-app"], targetType: "group", targetGroupIds: ["vip"],
        status: "draft", createdAt: "2026-05-14T15:00:00Z", createdBy: "Marketing Staff",
      },
    ],
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
function formatDateTime(dateStr: string) {
  return new Date(dateStr).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}
function getDisplayStatus(p: Promotion): string {
  if (p.stoppedAt) return "stopped";
  if (p.scheduledEnd) {
    const end = new Date(p.scheduledEnd);
    if (end <= new Date() && (p.status === "sent" || p.isRecurring)) return "stopped";
  }
  if (p.status === "sent" && p.isRecurring) return "running";
  return p.status;
}
function isExpired(p: Promotion): boolean {
  const s = getDisplayStatus(p);
  return s === "stopped" || s === "failed";
}

const ALL_CHANNELS: { value: MarketingChannel; label: string; icon: string }[] = [
  { value: "in-app", label: "In-App", icon: "ti-device-mobile" },
  { value: "email",  label: "Email",  icon: "ti-mail" },
];

// ─── Skeleton ──────────────────────────────────────────────────────────────────
function Skeleton({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <div
      className={`rounded-md ${className}`}
      style={{
        background: "linear-gradient(90deg,#f3f3f3 25%,#e8e8e8 50%,#f3f3f3 75%)",
        backgroundSize: "600px 100%",
        animation: "shimmer 1.5s infinite",
        ...style,
      }}
    />
  );
}
function PromotionsSkeleton() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-60" /><Skeleton className="h-3.5 w-72" />
        </div>
        <Skeleton className="h-9 w-36 rounded-xl flex-shrink-0" />
      </div>
      <div className="border-b border-gray-200 dark:border-gray-800">
        <div className="flex gap-0 -mb-px">
          {[80, 56, 64].map((w, i) => (
            <div key={i} className="flex items-center gap-2 px-4 py-3">
              <Skeleton className="h-3.5" style={{ width: w }} />
              <Skeleton className="h-4 w-6 rounded-full" />
            </div>
          ))}
        </div>
      </div>
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-4 border-b border-gray-100 dark:border-gray-800 last:border-0" style={{ opacity: 1 - i * 0.18 }}>
            <Skeleton className="h-5 w-20 rounded-full flex-shrink-0" />
            <div className="flex-1 min-w-0 flex flex-col gap-1.5">
              <Skeleton className="h-3.5" style={{ width: `${50 + (i % 3) * 12}%` }} />
              <Skeleton className="h-2.5 w-32" />
            </div>
            <Skeleton className="h-7 w-16 rounded-lg" />
          </div>
        ))}
      </div>
      <style>{`@keyframes shimmer{0%{background-position:-600px 0}100%{background-position:600px 0}}`}</style>
    </div>
  );
}

// ─── Confirm Modal ─────────────────────────────────────────────────────────────
function ConfirmModal({
  icon, iconBg, iconColor, title, description,
  confirmLabel, confirmBg, onClose, onConfirm, isLoading,
}: {
  icon: string; iconBg: string; iconColor: string; title: string; description: React.ReactNode;
  confirmLabel: string; confirmBg: string; onClose: () => void; onConfirm: () => void; isLoading?: boolean;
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
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-sm shadow-2xl overflow-hidden"
        style={{ animation: "slideUp 0.2s ease both" }}
      >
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
          <button onClick={onClose} disabled={isLoading} className="flex-1 py-2.5 text-sm font-medium rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors disabled:opacity-50">
            Cancel
          </button>
          <button onClick={onConfirm} disabled={isLoading} className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 text-sm font-semibold rounded-xl text-white transition-colors disabled:opacity-50" style={{ background: confirmBg }}>
            {isLoading ? <><i className="ti ti-loader-2 animate-spin" style={{ fontSize: 14 }} />Working...</> : confirmLabel}
          </button>
        </div>
      </div>
      <style>{`@keyframes fadeIn{from{opacity:0}to{opacity:1}}@keyframes slideUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}`}</style>
    </div>,
    document.body
  );
}

// ─── Promotion Detail ──────────────────────────────────────────────────────────
function PromotionDetail({ promotion: initial, campaign, onBack, onUpdate, onDelete, onStop }: {
  promotion: Promotion; campaign: Campaign;
  onBack: () => void; onUpdate: (u: Promotion) => void; onDelete: (id: string) => void; onStop: (id: string) => void;
}) {
  const [p,            setP]            = useState<Promotion>(initial);
  const [editing,      setEditing]      = useState(false);
  const [draft,        setDraft]        = useState<Promotion>(initial);
  const [errors,       setErrors]       = useState<Record<string, string>>({});
  const [warnings,     setWarnings]     = useState<Record<string, string>>({});
  const [modal,        setModal]        = useState<"stop" | "delete" | "send" | null>(null);
  const [isWorking,    setIsWorking]    = useState(false);
  const [saved,        setSaved]        = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(initial.imageUrl ?? null);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const displayStatus = getDisplayStatus(p);
  const isRunning = displayStatus === "running";
  const isStopped = displayStatus === "stopped";
  const isDraft   = p.status === "draft";

  useEffect(() => { setP(initial); setDraft(initial); setImagePreview(initial.imageUrl ?? null); }, [initial]);

  const inputCls = (err?: boolean) =>
    `w-full px-3.5 py-2.5 rounded-xl border text-sm text-gray-800 dark:text-white/90 bg-white dark:bg-gray-800 outline-none transition-colors focus:border-brand-500 ${err ? "border-red-400" : "border-gray-200 dark:border-gray-700"}`;

  function startEdit() { setDraft({ ...p }); setImagePreview(p.imageUrl ?? null); setEditing(true); setSaved(false); setWarnings({}); }
  function cancelEdit() { setDraft({ ...p }); setImagePreview(p.imageUrl ?? null); setEditing(false); setErrors({}); setWarnings({}); }

  function handleDraftField(field: "title" | "message", raw: string) {
    const sanitized = sanitizeText(raw);
    setDraft(d => ({ ...d, [field]: sanitized }));
    setErrors(e => ({ ...e, [field]: "" }));
    setWarnings(w => ({ ...w, [field]: detectSuspiciousInput(raw) ? "Unsafe content was detected and removed." : "" }));
  }

  function validate(): Record<string, string> {
    const e: Record<string, string> = {};
    if (!draft.title.trim() || draft.title.trim().length < 3) e.title = "Title must be at least 3 characters.";
    if (draft.title.length > LIMITS.promoTitle.max) e.title = `Title cannot exceed ${LIMITS.promoTitle.max} characters.`;
    if (!draft.message.trim()) e.message = "Message is required.";
    if (draft.message.length > LIMITS.promoMessage.max) e.message = `Message cannot exceed ${LIMITS.promoMessage.max} characters.`;
    if (!draft.channels.length) e.channels = "Select at least one channel.";
    return e;
  }

  function saveEdit() {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    const updated = { ...draft, title: cleanField(draft.title), message: cleanField(draft.message), imageUrl: imagePreview ?? undefined };
    setP(updated); setEditing(false); setErrors({}); setWarnings({}); setSaved(true);
    onUpdate(updated);
    setTimeout(() => setSaved(false), 3000);
  }

  function toggleChannel(ch: MarketingChannel) {
    setDraft(d => ({ ...d, channels: d.channels.includes(ch) ? d.channels.filter(c => c !== ch) : [...d.channels, ch] }));
    setErrors(e => ({ ...e, channels: "" }));
  }
  function handleImageFile(file: File) {
    if (!file.type.match(/^image\//)) return;
    const reader = new FileReader();
    reader.onload = e => setImagePreview(e.target?.result as string);
    reader.readAsDataURL(file);
  }
  function handleStop() {
    setIsWorking(true);
    setTimeout(() => {
      const updated = { ...p, stoppedAt: new Date().toISOString() };
      setP(updated); onStop(p.id); setIsWorking(false); setModal(null);
    }, 900);
  }
  function handleDelete() {
    setIsWorking(true);
    setTimeout(() => { setIsWorking(false); setModal(null); onDelete(p.id); onBack(); }, 700);
  }
  function handleSend() {
    setIsWorking(true);
    setTimeout(() => {
      const updated: Promotion = { ...p, status: "sent", sentAt: new Date().toISOString(), isRecurring: !p.scheduledEnd, stoppedAt: undefined };
      setP(updated); onUpdate(updated); setIsWorking(false); setModal(null); setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }, 1200);
  }

  const cur = editing ? draft : p;

  return (
    <>
      <div style={{ animation: "fadeSlideIn 0.2s ease both" }}>
        <div className="flex items-start gap-3 flex-wrap mb-6 pb-4 border-b border-gray-200 dark:border-gray-800">
          <button onClick={onBack} className="w-9 h-9 flex items-center justify-center rounded-xl text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex-shrink-0 mt-0.5">
            <i className="ti ti-arrow-left" style={{ fontSize: 18 }} />
          </button>
          <div className="flex flex-col min-w-0 flex-1">
            <div className="text-xs text-gray-400 dark:text-gray-500 mb-0.5">
              <span className="font-medium text-gray-500 dark:text-gray-400">{campaign.name}</span>
              <span className="mx-1.5">›</span><span>Promotion</span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm sm:text-base font-semibold text-gray-900 dark:text-white">{p.title}</span>
              <StatusBadge status={displayStatus as any} />
              {saved && <span className="inline-flex items-center gap-1 text-xs text-green-600 dark:text-green-400 font-medium"><i className="ti ti-check" style={{ fontSize: 12 }} />Saved</span>}
            </div>
            <span className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{p.createdBy} · {formatDate(p.createdAt)}</span>
          </div>
          <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
            {!editing ? (
              <>
                {isDraft && <button onClick={() => setModal("send")} className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold transition-colors flex-shrink-0"><i className="ti ti-send" style={{ fontSize: 15 }} />Send</button>}
                {isRunning && <button onClick={() => setModal("stop")} className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl border border-orange-200 dark:border-orange-800 text-sm font-medium text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-500/10 transition-colors flex-shrink-0"><i className="ti ti-player-stop" style={{ fontSize: 15 }} />Stop</button>}
                <button onClick={() => setModal("delete")} className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 hover:border-red-200 dark:hover:border-red-800 transition-colors flex-shrink-0">
                  <i className="ti ti-trash" style={{ fontSize: 15 }} /><span className="hidden sm:inline">Delete</span>
                </button>
                {!isStopped && <button onClick={startEdit} className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors flex-shrink-0"><i className="ti ti-pencil" style={{ fontSize: 15 }} />Edit</button>}
              </>
            ) : (
              <>
                <button onClick={cancelEdit} className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
                <button onClick={saveEdit} className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium transition-colors"><i className="ti ti-check" style={{ fontSize: 15 }} />Save</button>
              </>
            )}
          </div>
        </div>

        {(isRunning || isStopped) && !editing && (
          <div className={`mb-5 px-4 py-3 rounded-xl flex items-start gap-2.5 text-sm font-medium border ${isRunning ? "bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400 border-green-200 dark:border-green-500/20" : "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 border-red-200 dark:border-red-500/20"}`}>
            <i className={`ti ${isRunning ? "ti-activity" : "ti-player-stop"} flex-shrink-0 mt-0.5`} style={{ fontSize: 16 }} />
            <span>{isRunning ? "This is a recurring campaign with no set end date. Use Stop to manually end it." : p.scheduledEnd && new Date(p.scheduledEnd) <= new Date() ? `Campaign ended automatically on ${formatDateTime(p.scheduledEnd)}.` : `Campaign was manually stopped on ${p.stoppedAt ? formatDateTime(p.stoppedAt) : "—"}.`}</span>
          </div>
        )}
        {editing && (
          <div className="mb-5 px-4 py-3 rounded-xl flex items-center gap-2.5 text-sm font-medium bg-brand-50 dark:bg-brand-500/10 text-brand-700 dark:text-brand-400 border border-brand-200 dark:border-brand-500/20">
            <i className="ti ti-pencil flex-shrink-0" style={{ fontSize: 16 }} />Editing mode — make your changes and click Save when done.
          </div>
        )}

        <div className="flex flex-col gap-5">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Promotion Title</p>
              {editing && <span className={`text-xs tabular-nums ${draft.title.length > LIMITS.promoTitle.max ? "text-red-500 font-semibold" : "text-gray-400"}`}>{draft.title.length}/{LIMITS.promoTitle.max}</span>}
            </div>
            {editing ? (
              <>
                <input type="text" value={draft.title} onChange={e => handleDraftField("title", e.target.value)} maxLength={LIMITS.promoTitle.max + 10} className={inputCls(!!errors.title)} placeholder="e.g. Summer Sale – 50% Off" />
                {errors.title && <p className="text-xs text-red-500 mt-1 flex items-center gap-1"><i className="ti ti-alert-circle" style={{ fontSize: 11 }} />{errors.title}</p>}
                {warnings.title && <p className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 mt-1"><i className="ti ti-shield-exclamation" style={{ fontSize: 12 }} />{warnings.title}</p>}
              </>
            ) : <p className="text-lg font-semibold text-gray-900 dark:text-white">{p.title}</p>}
          </div>

          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Message</p>
              {editing && <span className={`text-xs tabular-nums ${draft.message.length > LIMITS.promoMessage.max ? "text-red-500 font-semibold" : "text-gray-400"}`}>{draft.message.length}/{LIMITS.promoMessage.max}</span>}
            </div>
            {editing ? (
              <>
                <textarea rows={5} value={draft.message} onChange={e => handleDraftField("message", e.target.value)} maxLength={LIMITS.promoMessage.max + 20} className={`${inputCls(!!errors.message)} resize-y`} placeholder="Write your promotional message here..." />
                {errors.message && <p className="text-xs text-red-500 mt-1 flex items-center gap-1"><i className="ti ti-alert-circle" style={{ fontSize: 11 }} />{errors.message}</p>}
                {warnings.message && <p className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 mt-1"><i className="ti ti-shield-exclamation" style={{ fontSize: 12 }} />{warnings.message}</p>}
              </>
            ) : <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">{p.message || <span className="italic text-gray-400">No message.</span>}</p>}
          </div>

          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-5 sm:p-6">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Promotional Image{editing && <span className="normal-case font-normal ml-1 text-gray-400">(Optional)</span>}</p>
            {editing ? (imagePreview ? (
              <div className="relative rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700">
                <img src={imagePreview} alt="Preview" className="w-full max-h-56 object-cover" />
                <button onClick={() => setImagePreview(null)} className="absolute top-2 right-2 w-7 h-7 flex items-center justify-center rounded-lg bg-black/50 text-white hover:bg-black/70 transition-colors"><i className="ti ti-x" style={{ fontSize: 13 }} /></button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center gap-2 py-8 rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 cursor-pointer transition-colors">
                <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center"><i className="ti ti-photo text-gray-400" style={{ fontSize: 20 }} /></div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Drop or <span className="text-brand-500 font-medium">browse</span></p>
                <input type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleImageFile(f); }} />
              </label>
            )) : (imagePreview ? (
              <>
                <div className="rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 cursor-zoom-in relative group" onClick={() => setLightboxOpen(true)}>
                  <img src={imagePreview} alt={p.title} className="w-full max-h-64 object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-200 flex items-center justify-center">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 w-9 h-9 rounded-full bg-white/90 dark:bg-gray-900/90 flex items-center justify-center shadow-lg">
                      <i className="ti ti-arrows-maximize text-gray-700 dark:text-gray-200" style={{ fontSize: 16 }} />
                    </div>
                  </div>
                </div>
                {lightboxOpen && createPortal(
                  <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" style={{ animation: "fadeIn 0.15s ease both" }} onClick={() => setLightboxOpen(false)}>
                    <div className="relative max-w-4xl w-full max-h-[90vh] flex items-center justify-center" style={{ animation: "slideUp 0.2s ease both" }} onClick={e => e.stopPropagation()}>
                      <img src={imagePreview} alt={p.title} className="rounded-2xl max-h-[85vh] w-auto max-w-full object-contain shadow-2xl" />
                      <button onClick={() => setLightboxOpen(false)} className="absolute top-3 right-3 w-9 h-9 flex items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors"><i className="ti ti-x" style={{ fontSize: 16 }} /></button>
                    </div>
                  </div>,
                  document.body
                )}
              </>
            ) : (
              <div className="flex items-center gap-2 text-sm text-gray-400 dark:text-gray-500 italic"><i className="ti ti-photo-off" style={{ fontSize: 16 }} />No image attached.</div>
            ))}
          </div>

          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-5 sm:p-6">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Channels</p>
            {editing ? (
              <>
                <div className="flex flex-wrap gap-2">
                  {ALL_CHANNELS.map(ch => {
                    const active = draft.channels.includes(ch.value);
                    return (<button key={ch.value} type="button" onClick={() => toggleChannel(ch.value)} className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium border transition-all ${active ? "border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400 dark:border-brand-500" : "border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-gray-300"}`}><i className={`ti ${ch.icon}`} style={{ fontSize: 14 }} />{ch.label}</button>);
                  })}
                </div>
                {errors.channels && <p className="text-xs text-red-500 mt-2 flex items-center gap-1"><i className="ti ti-alert-circle" style={{ fontSize: 11 }} />{errors.channels}</p>}
              </>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {p.channels.length > 0 ? p.channels.map(ch => <ChannelBadge key={ch} channel={ch} size="sm" />) : <span className="text-sm text-gray-400 italic">No channels selected.</span>}
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-5 sm:p-6">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Target Audience</p>
            <div className="flex items-center gap-2 flex-wrap">
              <i className="ti ti-users text-gray-400" style={{ fontSize: 16 }} />
              <span className="text-sm text-gray-700 dark:text-gray-200 font-medium">
                {cur.targetType === "all" ? "All Customers" : cur.targetType === "group" ? (cur.targetGroupIds ?? []).length > 0 ? (cur.targetGroupIds ?? []).map(id => CUSTOMER_GROUPS.find(g => g.id === id)?.name ?? id).join(", ") : "No groups selected" : `${(cur.targetCustomerIds ?? []).length} individual(s) selected`}
              </span>
              {p.recipientCount !== undefined && <span className="text-xs text-gray-400">· {p.recipientCount.toLocaleString()} recipients</span>}
            </div>
          </div>

          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-5 sm:p-6">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-4">Schedule</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div><p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Starts</p><p className="text-sm text-gray-800 dark:text-gray-200 font-medium">{p.scheduledAt ? formatDateTime(p.scheduledAt) : "Immediately"}</p></div>
              <div><p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Ends</p><p className={`text-sm font-medium ${p.scheduledEnd && new Date(p.scheduledEnd) <= new Date() ? "text-red-500 dark:text-red-400" : "text-gray-800 dark:text-gray-200"}`}>{p.scheduledEnd ? `${formatDateTime(p.scheduledEnd)}${new Date(p.scheduledEnd) <= new Date() ? " (expired)" : ""}` : isRunning ? "No set end date" : "—"}</p></div>
              {(p as any).recurringDays?.length > 0 && (<div className="sm:col-span-2"><p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-2">Repeats on</p><div className="flex gap-1.5 flex-wrap">{(p as any).recurringDays.map((d: string) => (<span key={d} className="inline-flex items-center px-2.5 py-1 rounded-lg bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 text-xs font-semibold border border-brand-200 dark:border-brand-500/20">{d}</span>))}</div></div>)}
              {p.sentAt && (<div><p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Sent on</p><p className="text-sm text-gray-800 dark:text-gray-200 font-medium">{formatDateTime(p.sentAt)}</p></div>)}
            </div>
          </div>

          {p.recipientCount !== undefined && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                { label: "Recipients", value: p.recipientCount.toLocaleString(), icon: "ti-users" },
                { label: "Created by", value: p.createdBy, icon: "ti-user" },
                { label: "Created on", value: formatDate(p.createdAt), icon: "ti-calendar-event" },
              ].map(s => (
                <div key={s.label} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-4">
                  <div className="flex items-center gap-2 mb-2"><i className={`ti ${s.icon} text-gray-400`} style={{ fontSize: 14 }} /><span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{s.label}</span></div>
                  <p className="text-sm font-semibold text-gray-800 dark:text-white truncate">{s.value}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {modal === "send" && <ConfirmModal icon="ti-send" iconBg="rgb(239 246 255)" iconColor="var(--color-brand-500,#3B82F6)" title="Send this promotion?" description={<>Campaign <strong className="text-gray-700 dark:text-gray-300">&ldquo;{p.title}&rdquo;</strong> will be broadcast immediately. This cannot be undone.</>} confirmLabel="Send now" confirmBg="var(--color-brand-500,#3B82F6)" onClose={() => setModal(null)} onConfirm={handleSend} isLoading={isWorking} />}
      {modal === "stop" && <ConfirmModal icon="ti-player-stop" iconBg="#FFF7ED" iconColor="#F97316" title="Stop this promotion?" description={<><strong className="text-gray-700 dark:text-gray-300">&ldquo;{p.title}&rdquo;</strong> will stop immediately.</>} confirmLabel="Stop" confirmBg="#F97316" onClose={() => setModal(null)} onConfirm={handleStop} isLoading={isWorking} />}
      {modal === "delete" && <ConfirmModal icon="ti-trash" iconBg="#FEF2F2" iconColor="#EF4444" title="Delete this promotion?" description={<><strong className="text-gray-700 dark:text-gray-300">&ldquo;{p.title}&rdquo;</strong> will be permanently removed.</>} confirmLabel="Delete" confirmBg="#EF4444" onClose={() => setModal(null)} onConfirm={handleDelete} isLoading={isWorking} />}
      <style>{`@keyframes fadeSlideIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}@keyframes fadeIn{from{opacity:0}to{opacity:1}}@keyframes slideUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}`}</style>
    </>
  );
}

// ─── Add Promotion Page ────────────────────────────────────────────────────────
function AddPromotionPage({ campaign, onBack, onAdd }: {
  campaign: Campaign; onBack: () => void; onAdd: (payload: CreatePromotionPayload) => void;
}) {
  return (
    <div style={{ animation: "fadeSlideIn 0.2s ease both" }}>
      <div className="flex items-start gap-3 flex-wrap mb-6 pb-4 border-b border-gray-200 dark:border-gray-800">
        <button onClick={onBack} className="w-9 h-9 flex items-center justify-center rounded-xl text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex-shrink-0 mt-0.5">
          <i className="ti ti-arrow-left" style={{ fontSize: 18 }} />
        </button>
        <div className="flex flex-col min-w-0 flex-1">
          <div className="text-xs text-gray-400 dark:text-gray-500 mb-0.5">
            <span className="font-medium text-gray-500 dark:text-gray-400">{campaign.name}</span>
            <span className="mx-1.5">›</span><span>Add Promotion</span>
          </div>
          <h1 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">New Promotion</h1>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">Fill in the details below to add a promotion to this campaign.</p>
        </div>
      </div>
      <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-6">
        <PromotionForm onSuccess={(payload) => onAdd(payload)} onCancel={onBack} />
      </div>
      <style>{`@keyframes fadeSlideIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}`}</style>
    </div>
  );
}

// ─── Campaign Detail ───────────────────────────────────────────────────────────
function CampaignDetail({ campaign: initial, onBack, onUpdateCampaign, onDeleteCampaign }: {
  campaign: Campaign; onBack: () => void; onUpdateCampaign: (c: Campaign) => void; onDeleteCampaign: (id: string) => void;
}) {
  const [camp,        setCamp]        = useState<Campaign>(initial);
  const [view,        setView]        = useState<null | "add" | Promotion>(null);
  const [deleteModal, setDeleteModal] = useState<"campaign" | null>(null);
  const [isWorking,   setIsWorking]   = useState(false);
  const [, setTick] = useState(0);

  useEffect(() => { setCamp(initial); }, [initial]);
  useEffect(() => { const id = setInterval(() => setTick(t => t + 1), 30_000); return () => clearInterval(id); }, []);

  function syncCamp(updated: Campaign) { setCamp(updated); onUpdateCampaign(updated); }
  function handleUpdatePromo(updated: Promotion) { syncCamp({ ...camp, promotions: camp.promotions.map(p => p.id === updated.id ? updated : p) }); }
  function handleDeletePromo(id: string) { syncCamp({ ...camp, promotions: camp.promotions.filter(p => p.id !== id) }); setView(null); }
  function handleStopPromo(id: string) { syncCamp({ ...camp, promotions: camp.promotions.map(p => p.id === id ? { ...p, stoppedAt: new Date().toISOString() } : p) }); }
  function handleAddPromo(payload: CreatePromotionPayload) {
    const now = new Date().toISOString();
    const newPromo: Promotion = {
      id: `promo-${Date.now()}`, campaignId: camp.id,
      title: cleanField(payload.title), message: cleanField(payload.message),
      channels: payload.channels, targetType: payload.targetType,
      targetGroupIds: payload.targetGroupIds, targetCustomerIds: payload.targetCustomerIds,
      scheduledAt: payload.scheduledAt, scheduledEnd: (payload as any).scheduledEnd,
      recurringDays: (payload as any).recurringDays, imageUrl: (payload as any).imageUrl,
      status: (payload.status ?? "sent") as Promotion["status"],
      sentAt: payload.status !== "draft" ? now : undefined,
      isRecurring: payload.status !== "draft" && !payload.scheduledAt,
      createdAt: now, createdBy: "Marketing Staff",
    };
    syncCamp({ ...camp, promotions: [newPromo, ...camp.promotions] });
    setView(null);
  }
  function handleDeleteCampaign() {
    setIsWorking(true);
    setTimeout(() => { setIsWorking(false); setDeleteModal(null); onDeleteCampaign(camp.id); onBack(); }, 700);
  }

  if (view === "add") return <AddPromotionPage campaign={camp} onBack={() => setView(null)} onAdd={handleAddPromo} />;
  if (view && typeof view === "object") {
    const live = camp.promotions.find(p => p.id === (view as Promotion).id) ?? (view as Promotion);
    return <PromotionDetail promotion={live} campaign={camp} onBack={() => setView(null)} onUpdate={handleUpdatePromo} onDelete={handleDeletePromo} onStop={handleStopPromo} />;
  }

  const activePromos  = camp.promotions.filter(p => { const s = getDisplayStatus(p); return s === "sent" || s === "running" || s === "scheduled"; });
  const draftPromos   = camp.promotions.filter(p => p.status === "draft");
  const expiredPromos = camp.promotions.filter(p => isExpired(p));

  return (
    <>
      <div style={{ animation: "fadeSlideIn 0.2s ease both" }}>
        <div className="flex items-start gap-3 flex-wrap mb-6 pb-4 border-b border-gray-200 dark:border-gray-800">
          <button onClick={onBack} className="w-9 h-9 flex items-center justify-center rounded-xl text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex-shrink-0 mt-0.5">
            <i className="ti ti-arrow-left" style={{ fontSize: 18 }} />
          </button>
          <div className="flex flex-col min-w-0 flex-1">
            <h1 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">{camp.name}</h1>
            {camp.description && <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{camp.description}</p>}
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{camp.createdBy} · {formatDate(camp.createdAt)} · {camp.promotions.length} promotion{camp.promotions.length !== 1 ? "s" : ""}</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
            <button onClick={() => setView("add")} className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold transition-colors flex-shrink-0">
              <i className="ti ti-plus" style={{ fontSize: 15 }} />Add Promotion
            </button>
            <button onClick={() => setDeleteModal("campaign")} className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 hover:border-red-200 dark:hover:border-red-800 transition-colors flex-shrink-0">
              <i className="ti ti-trash" style={{ fontSize: 15 }} /><span className="hidden sm:inline">Delete Campaign</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {[
            { label: "Total Promotions", value: camp.promotions.length, icon: "ti-speakerphone", color: "text-brand-600 dark:text-brand-400", bg: "bg-brand-50 dark:bg-brand-500/10" },
            { label: "Active", value: activePromos.length, icon: "ti-activity", color: "text-green-700 dark:text-green-400", bg: "bg-green-50 dark:bg-green-500/10" },
            { label: "Drafts", value: draftPromos.length, icon: "ti-file-text", color: "text-gray-600 dark:text-gray-300", bg: "bg-gray-100 dark:bg-gray-800" },
            { label: "Expired", value: expiredPromos.length, icon: "ti-player-stop", color: "text-red-600 dark:text-red-400", bg: "bg-red-50 dark:bg-red-500/10" },
          ].map(s => (
            <div key={s.label} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-4">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-2 ${s.bg}`}><i className={`ti ${s.icon} ${s.color}`} style={{ fontSize: 15 }} /></div>
              <p className="text-xl font-bold text-gray-900 dark:text-white">{s.value}</p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>

        {camp.promotions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 py-14 flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center"><i className="ti ti-speakerphone text-gray-400" style={{ fontSize: 22 }} /></div>
            <p className="text-sm text-gray-400 dark:text-gray-500 text-center px-4">No promotions yet. Add your first one to this campaign.</p>
            <button onClick={() => setView("add")} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold transition-colors mt-1"><i className="ti ti-plus" style={{ fontSize: 14 }} />Add Promotion</button>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {activePromos.length > 0 && <PromotionSection title="Active" icon="ti-activity" iconColor="text-green-600 dark:text-green-400" promotions={activePromos} onSelect={p => setView(p)} />}
            {draftPromos.length > 0 && <PromotionSection title="Drafts" icon="ti-file-text" iconColor="text-gray-500 dark:text-gray-400" promotions={draftPromos} onSelect={p => setView(p)} />}
            {expiredPromos.length > 0 && <PromotionSection title="History / Expired" icon="ti-history" iconColor="text-red-500 dark:text-red-400" promotions={expiredPromos} onSelect={p => setView(p)} />}
          </div>
        )}
      </div>

      {deleteModal === "campaign" && (
        <ConfirmModal icon="ti-trash" iconBg="#FEF2F2" iconColor="#EF4444"
          title="Delete this campaign?"
          description={<>Campaign <strong className="text-gray-700 dark:text-gray-300">&ldquo;{camp.name}&rdquo;</strong> and all its promotions will be permanently removed.</>}
          confirmLabel="Delete Campaign" confirmBg="#EF4444"
          onClose={() => setDeleteModal(null)} onConfirm={handleDeleteCampaign} isLoading={isWorking} />
      )}
      <style>{`@keyframes fadeSlideIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}`}</style>
    </>
  );
}

// ─── Promotion Section ────────────────────────────────────────────────────────
function PromotionSection({ title, icon, iconColor, promotions, onSelect }: {
  title: string; icon: string; iconColor: string; promotions: Promotion[]; onSelect: (p: Promotion) => void;
}) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <i className={`ti ${icon} ${iconColor}`} style={{ fontSize: 15 }} />
        <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest">{title}</span>
        <span className="text-[10px] font-bold text-gray-400 bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded-full">{promotions.length}</span>
      </div>
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden">
        <ul className="divide-y divide-gray-100 dark:divide-gray-800">
          {promotions.map(p => {
            const ds = getDisplayStatus(p);
            return (
              <li key={p.id}>
                <button onClick={() => onSelect(p)} className="group w-full flex items-center gap-3 px-4 py-3.5 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors text-left">
                  <StatusBadge status={ds as any} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-800 dark:text-white/90 truncate group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">{p.title}</p>
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                      <span className="text-xs text-gray-400 dark:text-gray-500">{formatDate(p.createdAt)}</span>
                      {p.scheduledEnd && (<span className={`text-xs ${new Date(p.scheduledEnd) <= new Date() ? "text-red-400" : "text-gray-400 dark:text-gray-500"}`}>· ends {formatDate(p.scheduledEnd)}{new Date(p.scheduledEnd) <= new Date() ? " (expired)" : ""}</span>)}
                      {p.recipientCount !== undefined && (<span className="text-xs text-gray-400 dark:text-gray-500 hidden sm:inline">· {p.recipientCount.toLocaleString()} recipients</span>)}
                    </div>
                  </div>
                  <div className="hidden sm:flex items-center gap-1 flex-shrink-0">
                    {p.channels.slice(0, 2).map(ch => <ChannelBadge key={ch} channel={ch} size="sm" />)}
                    {p.channels.length > 2 && <span className="text-xs text-gray-400">+{p.channels.length - 2}</span>}
                  </div>
                  <i className="ti ti-chevron-right text-gray-300 dark:text-gray-600 flex-shrink-0" style={{ fontSize: 14 }} />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

// ─── Campaign Row ──────────────────────────────────────────────────────────────
function CampaignRow({ campaign, onClick, onDelete }: {
  campaign: Campaign; onClick: () => void; onDelete: () => void;
}) {
  const [, setTick] = useState(0);
  useEffect(() => { const id = setInterval(() => setTick(t => t + 1), 30_000); return () => clearInterval(id); }, []);

  const promotions   = campaign.promotions;
  const activeCount  = promotions.filter(p => { const s = getDisplayStatus(p); return s === "sent" || s === "running" || s === "scheduled"; }).length;
  const draftCount   = promotions.filter(p => p.status === "draft").length;
  const expiredCount = promotions.filter(p => isExpired(p)).length;
  const overallStatus = promotions.length === 0 ? "draft" : activeCount > 0 ? "running" : draftCount > 0 ? "draft" : "stopped";
  const allChannels  = Array.from(new Set(promotions.flatMap(p => p.channels)));

  return (
    <li className="group">
      <div className="flex items-center gap-3 px-4 py-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
        <button onClick={onClick} className="min-w-0 flex-1 flex items-start gap-3 text-left">
          <div className="flex-shrink-0 mt-0.5"><StatusBadge status={overallStatus as any} /></div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-gray-800 dark:text-white/90 truncate group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">{campaign.name}</p>
            {campaign.description && <p className="text-xs text-gray-400 dark:text-gray-500 truncate mt-0.5">{campaign.description}</p>}
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              <span className="text-xs text-gray-400">{formatDate(campaign.createdAt)}</span>
              <span className="text-xs text-gray-300 dark:text-gray-600">·</span>
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">{promotions.length} promotion{promotions.length !== 1 ? "s" : ""}</span>
              {activeCount > 0 && <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-green-50 dark:bg-green-500/10 text-green-600 dark:text-green-400">{activeCount} active</span>}
              {draftCount > 0 && <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400">{draftCount} draft</span>}
              {expiredCount > 0 && <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-red-50 dark:bg-red-500/10 text-red-500 dark:text-red-400">{expiredCount} expired</span>}
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-1 flex-shrink-0 mt-0.5">
            {allChannels.slice(0, 2).map(ch => <ChannelBadge key={ch} channel={ch} size="sm" />)}
            {allChannels.length > 2 && <span className="text-xs text-gray-400">+{allChannels.length - 2}</span>}
          </div>
        </button>
        <div className="flex items-center gap-1 flex-shrink-0">
          <button onClick={e => { e.stopPropagation(); onDelete(); }} className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-400 hover:text-red-500 hover:border-red-200 hover:bg-red-50 dark:hover:text-red-400 dark:hover:border-red-800 dark:hover:bg-red-500/10 transition-colors"><i className="ti ti-trash" style={{ fontSize: 13 }} /></button>
          <button onClick={onClick} className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"><i className="ti ti-chevron-right" style={{ fontSize: 13 }} /></button>
        </div>
      </div>
    </li>
  );
}

// ─── Create Campaign + First Promotion ────────────────────────────────────────
function CreateCampaignForm({ onSuccess, onCancel }: {
  onSuccess: (name: string, description: string, payload: CreatePromotionPayload) => void;
  onCancel: () => void;
}) {
  const [step, setStep] = useState<1 | 2>(1);

  // ── Campaign name state ────────────────────────────────────────────────────
  const [nameValue,   setNameValue]   = useState("");
  const [nameError,   setNameError]   = useState("");
  const [nameWarning, setNameWarning] = useState("");
  const [nameTouched, setNameTouched] = useState(false);

  // ── Campaign description state ─────────────────────────────────────────────
  const [descValue,   setDescValue]   = useState("");
  const [descError,   setDescError]   = useState("");
  const [descWarning, setDescWarning] = useState("");

  // ── Name: live validation fires once the field has been touched ────────────
  function handleNameChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw       = e.target.value;
    const sus       = detectSuspiciousInput(raw);
    const sanitized = normalizeText(raw);
    setNameValue(sanitized);
    setNameWarning(sus ? "Unsafe content was detected and removed." : "");
    // Only update the visible error after the user has already attempted Next
    if (nameTouched) {
      setNameError(validateCampaignName(sanitized));
    }
  }

  function handleNameBlur() {
    // Trim + validate on blur as well (matches the PromotionForm pattern)
    const trimmed = nameValue.trim();
    setNameValue(trimmed);
    setNameTouched(true);
    setNameError(validateCampaignName(trimmed));
  }

  // ── Description: live char-count + sanitize warning ───────────────────────
  function handleDescChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    const raw       = e.target.value;
    const sus       = detectSuspiciousInput(raw);
    const sanitized = normalizeText(raw);
    setDescValue(sanitized);
    setDescWarning(sus ? "Unsafe content was detected and removed." : "");
    setDescError(validateCampaignDesc(sanitized));
  }

  // ── Next: validates on click, shows error, advances only on success ────────
  function handleNext() {
    setNameTouched(true);
    const trimmed = nameValue.trim();
    setNameValue(trimmed);
    const err = validateCampaignName(trimmed);
    setNameError(err);
    if (err) return;
    setStep(2);
  }

  // ── Back from step 2 → step 1 (values are preserved) ─────────────────────
  function handleBackToStep1() {
    setStep(1);
  }

  const inputBase = (hasErr: boolean) =>
    `w-full px-3.5 py-2.5 rounded-xl border text-sm text-gray-800 dark:text-white/90 bg-white dark:bg-gray-800 outline-none transition-colors ${
      hasErr
        ? "border-red-400 focus:ring-2 focus:ring-red-400/20 focus:border-red-400"
        : "border-gray-200 dark:border-gray-700 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
    }`;

  return (
    <div className="flex flex-col gap-5">
      {/* ── Step indicator ── */}
      <div className="flex items-center gap-3">
        <div className={`flex items-center gap-2 text-xs font-semibold ${step === 1 ? "text-brand-600 dark:text-brand-400" : "text-gray-400"}`}>
          <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${step === 1 ? "bg-brand-500 text-white" : "bg-gray-100 dark:bg-gray-800 text-gray-400"}`}>
            {step > 1
              ? <i className="ti ti-check" style={{ fontSize: 11 }} />
              : "1"}
          </span>
          Campaign Info
        </div>
        <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
        <div className={`flex items-center gap-2 text-xs font-semibold ${step === 2 ? "text-brand-600 dark:text-brand-400" : "text-gray-400"}`}>
          <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${step === 2 ? "bg-brand-500 text-white" : "bg-gray-100 dark:bg-gray-800 text-gray-400"}`}>2</span>
          First Promotion
        </div>
      </div>

      {step === 1 ? (
        /* ── STEP 1: Campaign Info ─────────────────────────────────────────── */
        <div className="flex flex-col gap-4">

          {/* Campaign Name */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">
                Campaign Name <span className="text-red-500">*</span>
              </label>
              <span className={`text-xs tabular-nums ${nameValue.length > LIMITS.campaignName.max ? "text-red-500 font-semibold" : "text-gray-400"}`}>
                {nameValue.length}/{LIMITS.campaignName.max}
              </span>
            </div>
            <input
              type="text"
              value={nameValue}
              onChange={handleNameChange}
              onBlur={handleNameBlur}
              maxLength={LIMITS.campaignName.max + 10}
              placeholder="e.g. Summer Sale 2026"
              className={inputBase(!!nameError)}
              autoComplete="off"
            />
            {nameError && (
              <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                <i className="ti ti-alert-circle" style={{ fontSize: 11 }} />{nameError}
              </p>
            )}
            {nameWarning && (
              <p className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 mt-1">
                <i className="ti ti-shield-exclamation" style={{ fontSize: 12 }} />{nameWarning}
              </p>
            )}
          </div>

          {/* Campaign Description */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest flex items-center gap-1">
                Description
                <span className="text-[10px] font-semibold text-gray-400 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded-full normal-case ml-1">Optional</span>
              </label>
              <span className={`text-xs tabular-nums ${descValue.length > LIMITS.campaignDescription.max ? "text-red-500 font-semibold" : "text-gray-400"}`}>
                {descValue.length}/{LIMITS.campaignDescription.max}
              </span>
            </div>
            <textarea
              rows={3}
              value={descValue}
              onChange={handleDescChange}
              maxLength={LIMITS.campaignDescription.max + 10}
              placeholder="Brief description of this campaign's goal..."
              className={`${inputBase(!!descError)} resize-none`}
            />
            {descError && (
              <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                <i className="ti ti-alert-circle" style={{ fontSize: 11 }} />{descError}
              </p>
            )}
            {descWarning && (
              <p className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 mt-1">
                <i className="ti ti-shield-exclamation" style={{ fontSize: 12 }} />{descWarning}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-800">
            <button
              onClick={onCancel}
              className="px-4 py-2.5 text-sm font-medium rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold rounded-xl bg-brand-500 hover:bg-brand-600 text-white transition-colors"
            >
              Next: Add Promotion <i className="ti ti-arrow-right" style={{ fontSize: 14 }} />
            </button>
          </div>
        </div>
      ) : (
        /* ── STEP 2: First Promotion ───────────────────────────────────────── */
        <div className="flex flex-col gap-4">
          {/* Campaign context banner with inline back link */}
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-brand-50 dark:bg-brand-500/10 border border-brand-200 dark:border-brand-500/20">
            <span className="text-xs text-brand-700 dark:text-brand-400 font-medium truncate">
              Campaign: <strong>{nameValue}</strong>
            </span>
            {/* ← Back button: returns to Step 1, preserving entered values */}
            <button
              type="button"
              onClick={handleBackToStep1}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline flex-shrink-0 whitespace-nowrap"
            >
              <i className="ti ti-arrow-left" style={{ fontSize: 12 }} />
              Edit campaign info
            </button>
          </div>

          <PromotionForm
            onSuccess={payload => onSuccess(cleanField(nameValue), cleanField(descValue), payload)}
            onCancel={handleBackToStep1}
          />
        </div>
      )}
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────
export default function ViewPromotions() {
  const [isLoading,    setIsLoading]    = useState(true);
  const [activeTab,    setActiveTab]    = useState<Tab>("campaigns");
  const [animKey,      setAnimKey]      = useState(0);
  const [campaigns,    setCampaigns]    = useState<Campaign[]>(SEED_CAMPAIGNS);
  const [view,         setView]         = useState<null | "create" | Campaign>(null);
  const [deletingCamp, setDeletingCamp] = useState<Campaign | null>(null);
  const [isDeleting,   setIsDeleting]   = useState(false);
  const [search,       setSearch]       = useState("");
  const [, setTick] = useState(0);

  useEffect(() => { const id = setInterval(() => setTick(t => t + 1), 60_000); return () => clearInterval(id); }, []);
  useEffect(() => { const t = setTimeout(() => setIsLoading(false), 1400); return () => clearTimeout(t); }, []);

  if (isLoading) return <div className="p-4 sm:p-6 mx-auto w-full"><PromotionsSkeleton /></div>;

  function switchTab(tab: Tab) {
    if (tab === activeTab && view === null) return;
    setView(null); setActiveTab(tab); setAnimKey(k => k + 1);
  }

  function handleCreateCampaign(name: string, description: string, payload: CreatePromotionPayload) {
    const now = new Date().toISOString();
    const campId = `camp-${Date.now()}`;
    const newPromo: Promotion = {
      id: `promo-${Date.now()}`, campaignId: campId,
      title: cleanField(payload.title), message: cleanField(payload.message),
      channels: payload.channels, targetType: payload.targetType,
      targetGroupIds: payload.targetGroupIds, targetCustomerIds: payload.targetCustomerIds,
      scheduledAt: payload.scheduledAt, scheduledEnd: (payload as any).scheduledEnd,
      recurringDays: (payload as any).recurringDays, imageUrl: (payload as any).imageUrl,
      status: (payload.status ?? "sent") as Promotion["status"],
      sentAt: payload.status !== "draft" ? now : undefined,
      isRecurring: payload.status !== "draft" && !payload.scheduledAt,
      createdAt: now, createdBy: "Marketing Staff",
    };
    const newCamp: Campaign = {
      id: campId,
      name: cleanField(name),
      description: cleanField(description),
      createdAt: now, createdBy: "Marketing Staff",
      promotions: [newPromo],
    };
    setCampaigns(prev => [newCamp, ...prev]);
    setView(null); setActiveTab("campaigns"); setAnimKey(k => k + 1);
  }

  function handleUpdateCampaign(updated: Campaign) {
    setCampaigns(prev => prev.map(c => c.id === updated.id ? updated : c));
    if (view && typeof view === "object" && (view as Campaign).id === updated.id) setView(updated);
  }
  function handleDeleteCampaign(id: string) {
    setCampaigns(prev => prev.filter(c => c.id !== id));
    setDeletingCamp(null);
    if (view && typeof view === "object" && (view as Campaign).id === id) { setView(null); setAnimKey(k => k + 1); }
  }
  function confirmDelete() {
    if (!deletingCamp) return;
    setIsDeleting(true);
    setTimeout(() => { handleDeleteCampaign(deletingCamp.id); setIsDeleting(false); }, 700);
  }

  function campHasActive(c: Campaign)  { return c.promotions.some(p => { const s = getDisplayStatus(p); return s === "sent" || s === "running" || s === "scheduled"; }); }
  function campHasDraft(c: Campaign)   { return c.promotions.some(p => p.status === "draft"); }
  function campHasHistory(c: Campaign) { return c.promotions.some(p => isExpired(p)); }

  const tabCampaigns: Record<Tab, Campaign[]> = {
    campaigns: campaigns.filter(campHasActive),
    drafts:    campaigns.filter(c => campHasDraft(c) && !campHasActive(c)),
    history:   campaigns.filter(c => campHasHistory(c) && !campHasActive(c) && !campHasDraft(c)),
  };

  const safeSearch = sanitizeText(search).toLowerCase();
  const filtered = tabCampaigns[activeTab].filter(c =>
    c.name.toLowerCase().includes(safeSearch) ||
    (c.description ?? "").toLowerCase().includes(safeSearch)
  );

  const TABS: { id: Tab; label: string; icon: string; count: number }[] = [
    { id: "campaigns", label: "Campaigns", icon: "ti ti-speakerphone", count: tabCampaigns.campaigns.length },
    { id: "drafts",    label: "Drafts",    icon: "ti ti-file-text",    count: tabCampaigns.drafts.length },
    { id: "history",   label: "History",   icon: "ti ti-history",      count: tabCampaigns.history.length },
  ];

  if (view && typeof view === "object") {
    const live = campaigns.find(c => c.id === (view as Campaign).id) ?? (view as Campaign);
    return (
      <div className="p-4 sm:p-6 mx-auto w-full">
        <CampaignDetail campaign={live} onBack={() => { setView(null); setAnimKey(k => k + 1); }} onUpdateCampaign={handleUpdateCampaign} onDeleteCampaign={handleDeleteCampaign} />
      </div>
    );
  }

  if (view === "create") {
    return (
      <div className="p-4 sm:p-6 mx-auto w-full flex flex-col gap-5">
        <div>
          <button onClick={() => setView(null)} className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors mb-4">
            <i className="ti ti-arrow-left" style={{ fontSize: 15 }} />Back to campaigns
          </button>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white/90">New Campaign</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Create a campaign container then add its first promotion.</p>
        </div>
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-6">
          <CreateCampaignForm onSuccess={handleCreateCampaign} onCancel={() => setView(null)} />
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 mx-auto w-full flex flex-col gap-5 overflow-hidden">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white/90">Marketing &amp; Promotions</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Campaigns contain one or more targeted promotions.</p>
        </div>
        <button onClick={() => setView("create")} className="flex-shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold transition-colors shadow-sm">
          <i className="ti ti-plus" style={{ fontSize: 15 }} />
          <span className="hidden sm:inline">New Campaign</span>
          <span className="sm:hidden">New</span>
        </button>
      </div>

      <div className="border-b border-gray-200 dark:border-gray-800">
        <div className="flex overflow-x-auto scrollbar-hide -mb-px">
          {TABS.map(tab => (
            <button key={tab.id} onClick={() => switchTab(tab.id)}
              className={`flex-shrink-0 inline-flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-all duration-200 whitespace-nowrap ${activeTab === tab.id ? "border-brand-500 text-brand-600 dark:text-brand-400" : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"}`}>
              <i className={tab.icon} style={{ fontSize: 15 }} aria-hidden="true" />
              {tab.label}
              {tab.count > 0 && (<span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${activeTab === tab.id ? "bg-brand-100 dark:bg-brand-500/20 text-brand-600 dark:text-brand-400" : "bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400"}`}>{tab.count}</span>)}
            </button>
          ))}
        </div>
      </div>

      <div key={animKey} style={{ animation: "tabFadeIn 0.25s ease both" }}>
        {tabCampaigns[activeTab].length === 0 ? (
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 py-14 flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
              <i className={`ti ${activeTab === "campaigns" ? "ti-speakerphone" : activeTab === "drafts" ? "ti-file-text" : "ti-history"} text-gray-400`} style={{ fontSize: 22 }} />
            </div>
            <p className="text-sm text-gray-400 dark:text-gray-500 text-center px-4">
              {activeTab === "campaigns" ? "No active campaigns yet. Create your first one!" : activeTab === "drafts" ? "No draft campaigns." : "No campaign history yet."}
            </p>
            {activeTab === "campaigns" && (
              <button onClick={() => setView("create")} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold transition-colors mt-1">
                <i className="ti ti-plus" style={{ fontSize: 14 }} />New Campaign
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-[140px] max-w-xs">
                <i className="ti ti-search absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 13 }} />
                <input
                  type="text"
                  placeholder="Search campaigns…"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  maxLength={120}
                  className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-brand-500 w-full"
                />
              </div>
              <p className="text-xs text-gray-400 dark:text-gray-500 whitespace-nowrap flex-shrink-0">{filtered.length} campaign{filtered.length !== 1 ? "s" : ""}</p>
            </div>
            {filtered.length === 0 ? (
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 py-10 text-center">
                <p className="text-sm text-gray-400 dark:text-gray-500">No campaigns match your search.</p>
              </div>
            ) : (
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden">
                <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                  {filtered.map(c => (
                    <CampaignRow key={c.id} campaign={c}
                      onClick={() => { setView(c); setAnimKey(k => k + 1); }}
                      onDelete={() => setDeletingCamp(c)} />
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      {deletingCamp && (
        <ConfirmModal icon="ti-trash" iconBg="#FEF2F2" iconColor="#EF4444"
          title="Delete campaign?"
          description={<><span className="font-medium text-gray-700 dark:text-gray-300">&ldquo;{deletingCamp.name}&rdquo;</span> and all its promotions will be permanently removed.</>}
          confirmLabel="Delete" confirmBg="#EF4444"
          onClose={() => setDeletingCamp(null)} onConfirm={confirmDelete} isLoading={isDeleting} />
      )}

      <style>{`
        @keyframes tabFadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
        .scrollbar-hide{scrollbar-width:none}.scrollbar-hide::-webkit-scrollbar{display:none}
      `}</style>
    </div>
  );
}