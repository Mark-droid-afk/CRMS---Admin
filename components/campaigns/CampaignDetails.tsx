"use client";

import React, { useState } from "react";
import { createPortal } from "react-dom";
import { useCampaigns } from "@/components/campaigns/CampaignsContext";
import type { CampaignChannel, Campaign } from "@/components/campaigns/types";

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; border: string }> = {
  active:    { label: "Active",    color: "#16a34a", bg: "#f0fdf4", border: "#bbf7d0" },
  scheduled: { label: "Scheduled", color: "#2563eb", bg: "#eff6ff", border: "#bfdbfe" },
  draft:     { label: "Draft",     color: "#9ca3af", bg: "#f9fafb", border: "#e5e7eb" },
  ended:     { label: "Ended",     color: "#6b7280", bg: "#f3f4f6", border: "#e5e7eb" },
};

const CHANNEL_CONFIG: Record<CampaignChannel, { icon: string; label: string; color: string }> = {
  email:    { icon: "ti-mail",          label: "Email",  color: "#2563eb" },
  "in-app": { icon: "ti-device-mobile", label: "In-App", color: "#7c3aed" },
};

const TEMPLATE_CONFIG: Record<string, { icon: string; label: string }> = {
  announcement: { icon: "ti-speakerphone", label: "Announcement" },
  promotional:  { icon: "ti-discount",     label: "Promotional"  },
  newsletter:   { icon: "ti-news",         label: "Newsletter"   },
  reminder:     { icon: "ti-clock",        label: "Reminder"     },
};

function fmt(dateStr: string) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });
}

function getRecurrenceLabel(c: Campaign): string {
  if (c.recurrence === "once")      return "One-time";
  if (c.recurrence === "scheduled") return "Scheduled";
  if (c.recurrence === "recurring") {
    if (c.recurringDays?.length) return c.recurringDays.map(d => d.charAt(0).toUpperCase() + d.slice(1)).join(", ");
    return "Daily";
  }
  return `Every ${String(c.recurrence).charAt(0).toUpperCase() + String(c.recurrence).slice(1)}`;
}

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[11px] font-semibold uppercase tracking-widest text-gray-400">{label}</span>
      <div className="text-sm text-gray-800 dark:text-gray-100">{children}</div>
    </div>
  );
}

function Divider() { return <div className="h-px bg-gray-100 dark:bg-gray-700" />; }

/* ─── Stop Confirmation (inline) ─────────────────────────────────────────── */

type StopPhase = "confirming" | "success" | "error";

function StopConfirmModal({
  campaign,
  onClose,
  onStop,
}: {
  campaign: Campaign;
  onClose: () => void;
  onStop: (id: string) => void;
}) {
  const [phase, setPhase] = useState<StopPhase>("confirming");

  function handleConfirm() {
    try {
      onStop(campaign.id);
      setPhase("success");
    } catch {
      setPhase("error");
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[600] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={phase === "success" ? onClose : undefined} />
      <div
        className="relative w-full max-w-sm bg-white dark:bg-[#0f1623] rounded-2xl border border-gray-200 dark:border-white/[0.07] shadow-2xl p-7 flex flex-col items-center gap-5 text-center"
        style={{ animation: "modalIn 0.25s cubic-bezier(0.34,1.2,0.64,1) both" }}
      >
        {/* Confirming */}
        {phase === "confirming" && <>
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl bg-red-50 dark:bg-red-500/10">🛑</div>
          <div>
            <p className="text-[15px] font-semibold text-gray-900 dark:text-gray-100 mb-1.5">Stop this campaign?</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
              You're about to stop <strong className="text-gray-700 dark:text-gray-200">"{campaign.title}"</strong>.
              It will be marked as <span className="font-semibold text-red-500">Ended</span> and can no longer be delivered.
            </p>
          </div>
          <div className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-medium bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-500/20">
            <span>⚠</span><span>This action cannot be undone.</span>
          </div>
          <div className="flex gap-2.5 w-full">
            <button onClick={onClose} className="flex-1 py-2.5 rounded-xl text-xs font-semibold bg-gray-100 dark:bg-white/[0.06] border border-gray-200 dark:border-white/[0.09] text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-white/10 transition-colors cursor-pointer">
              Keep running
            </button>
            <button onClick={handleConfirm} className="flex-1 py-2.5 rounded-xl text-xs font-semibold text-white bg-red-600 hover:bg-red-500 shadow-lg shadow-red-500/25 transition-colors cursor-pointer">
              Yes, stop it
            </button>
          </div>
        </>}

        {/* Success */}
        {phase === "success" && <>
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl bg-gray-100 dark:bg-white/[0.07]"
            style={{ animation: "popIn 0.35s cubic-bezier(0.34,1.56,0.64,1) both" }}>⏹️</div>
          <div>
            <p className="text-[15px] font-semibold text-gray-900 dark:text-gray-100 mb-1.5">Campaign stopped</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
              <strong className="text-gray-700 dark:text-gray-200">"{campaign.title}"</strong> has been stopped and is now marked as Ended.
            </p>
          </div>
          <div className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-medium bg-gray-100 dark:bg-white/[0.05] text-gray-500 dark:text-gray-400">
            <span>⏸</span><span>Status: Ended</span>
          </div>
          <button onClick={onClose} className="w-full py-2.5 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-lg shadow-blue-500/25 transition-colors cursor-pointer">
            Done
          </button>
        </>}

        {/* Error */}
        {phase === "error" && <>
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl bg-red-50 dark:bg-red-500/10"
            style={{ animation: "popIn 0.35s cubic-bezier(0.34,1.56,0.64,1) both" }}>❌</div>
          <div>
            <p className="text-[15px] font-semibold text-gray-900 dark:text-gray-100 mb-1.5">Something went wrong</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
              We couldn't stop <strong className="text-gray-700 dark:text-gray-200">"{campaign.title}"</strong>. Please try again.
            </p>
          </div>
          <div className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-medium bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400">
            <span>⚠</span><span>Error code: CAMPAIGN_STOP_FAILED</span>
          </div>
          <div className="flex gap-2.5 w-full">
            <button onClick={() => setPhase("confirming")} className="flex-1 py-2.5 rounded-xl text-xs font-semibold bg-gray-100 dark:bg-white/[0.06] border border-gray-200 dark:border-white/[0.09] text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-white/10 transition-colors cursor-pointer">
              Try again
            </button>
            <button onClick={onClose} className="flex-1 py-2.5 rounded-xl text-xs font-semibold text-white bg-red-600 hover:bg-red-500 shadow-lg shadow-red-500/20 transition-colors cursor-pointer">
              Dismiss
            </button>
          </div>
        </>}
      </div>
      <style>{`
        @keyframes popIn   { from { opacity:0; transform:scale(0.7); } to { opacity:1; transform:scale(1); } }
        @keyframes modalIn { from { opacity:0; transform:translateY(12px) scale(0.97); } to { opacity:1; transform:translateY(0) scale(1); } }
      `}</style>
    </div>,
    document.body
  );
}

/* ─── Main component ──────────────────────────────────────────────────────── */

const CampaignDetail: React.FC = () => {
  const { selectedCampaign, isDetailOpen, setIsDetailOpen, setSelectedCampaign, stopCampaign, sendCampaign } = useCampaigns();
  const [stoppingCampaign, setStoppingCampaign] = useState<Campaign | null>(null);

  if (!isDetailOpen || !selectedCampaign) return null;

  const c       = selectedCampaign;
  const status  = STATUS_CONFIG[c.status] ?? STATUS_CONFIG.draft;
  const tpl     = TEMPLATE_CONFIG[c.template] ?? { icon: "ti-layout", label: c.template };
  const onClose = () => { setIsDetailOpen(false); setSelectedCampaign(null); };

  return createPortal(
    <div className="fixed inset-0 z-[500] flex items-end sm:items-center justify-center p-0 sm:p-4 dark:bg-gray-950/50"
      style={{ animation: "overlayIn 0.2s ease both" }}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full sm:w-[480px] max-h-[92vh] bg-white rounded-t-3xl sm:rounded-2xl border border-gray-200 shadow-2xl flex flex-col dark:bg-gray-800 dark:border-gray-700"
        style={{ animation: "panelIn 0.25s cubic-bezier(0.34,1.56,0.64,1) both" }}>

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gray-50 dark:bg-gray-700 border border-gray-100 dark:border-gray-600 flex items-center justify-center flex-shrink-0">
              <i className={`ti ${tpl.icon} text-gray-500`} style={{ fontSize: 17 }} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white truncate">{c.title}</h2>
              <p className="text-xs text-gray-400">{tpl.label} Template</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors flex-shrink-0">
            <i className="ti ti-x" style={{ fontSize: 15 }} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border"
              style={{ color: status.color, background: status.bg, borderColor: status.border }}>
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: status.color }} />{status.label}
            </span>
            {c.channels.map(ch => {
              const cfg = CHANNEL_CONFIG[ch] ?? CHANNEL_CONFIG.email;
              return (
                <span key={ch} className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300">
                  <i className={`ti ${cfg.icon}`} style={{ fontSize: 11, color: cfg.color }} />{cfg.label}
                </span>
              );
            })}
            {c.recurrence !== "once" && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-500">
                <i className="ti ti-refresh" style={{ fontSize: 10 }} />{getRecurrenceLabel(c)}
              </span>
            )}
            {c.promotion && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-amber-50 border border-amber-100 text-amber-700">
                <i className="ti ti-tag" style={{ fontSize: 10 }} />{c.promotion}
              </span>
            )}
          </div>

          <Divider />
          <DetailRow label="Subject"><p className="font-medium dark:text-white">{c.subject}</p></DetailRow>
          <DetailRow label="Description"><p className="text-gray-600 dark:text-gray-300 leading-relaxed">{c.description}</p></DetailRow>

          {c.imageUrl && (
            <>
              <Divider />
              <DetailRow label="Image">
                <img src={c.imageUrl} alt="Campaign" className="mt-1 rounded-xl border border-gray-200 w-full max-h-40 object-cover" />
              </DetailRow>
            </>
          )}

          <Divider />
          <div className="grid grid-cols-2 gap-4">
            <DetailRow label="Start Date">{fmt(c.startDate)}</DetailRow>
            <DetailRow label="End Date">{fmt(c.endDate)}</DetailRow>
            <DetailRow label="Created">{fmt(c.createdAt)}</DetailRow>
            <DetailRow label="Template">{tpl.label}</DetailRow>
          </div>
          <Divider />
          <div className="grid grid-cols-2 gap-4">
            <DetailRow label="Recipients">
              <span className="text-base font-bold text-gray-900 dark:text-white">{c.recipients.toLocaleString()}</span>
            </DetailRow>
            {c.openRate != null && (
              <DetailRow label="Open Rate">
                <span className="text-base font-bold" style={{ color: c.openRate >= 50 ? "#16a34a" : "#f59e0b" }}>{c.openRate}%</span>
              </DetailRow>
            )}
          </div>

          {c.status === "ended" && (
            <>
              <Divider />
              <div className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600">
                <i className="ti ti-circle-check mt-0.5" style={{ fontSize: 14, color: "#6b7280" }} />
                <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                  This campaign has ended. It ran from {fmt(c.startDate)} to {fmt(c.endDate)}.
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer — Active */}
        {c.status === "active" && (
          <div className="flex items-center gap-3 px-6 py-4 border-t border-gray-100 dark:border-gray-700 flex-shrink-0">
            <button
              onClick={() => setStoppingCampaign(c)}
              className="flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-xl border border-red-200 text-red-500 hover:bg-red-50 transition-colors"
            >
              <i className="ti ti-player-stop" style={{ fontSize: 13 }} />Stop Campaign
            </button>
            <div className="flex-1 text-xs text-gray-400">Stopping will move this campaign to history.</div>
          </div>
        )}

        {/* Footer — Draft */}
        {c.status === "draft" && (
          <div className="flex items-center gap-3 px-6 py-4 border-t border-gray-100 dark:border-gray-700 flex-shrink-0">
            <button onClick={() => { sendCampaign(c.id); onClose(); }}
              className="flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition-colors shadow-sm">
              <i className="ti ti-send" style={{ fontSize: 13 }} />Send Campaign
            </button>
            <div className="flex-1 text-xs text-gray-400">This will launch the campaign immediately.</div>
          </div>
        )}
      </div>
      <style>{`
        @keyframes overlayIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes panelIn   { from { opacity: 0; transform: translateY(20px) scale(0.97) } to { opacity: 1; transform: none } }
      `}</style>

      {/* Stop modal — rendered inline, no separate file */}
      {stoppingCampaign && (
        <StopConfirmModal
          campaign={stoppingCampaign}
          onClose={() => { setStoppingCampaign(null); onClose(); }}
          onStop={stopCampaign}
        />
      )}
    </div>,
    document.body
  );
};

export default CampaignDetail;