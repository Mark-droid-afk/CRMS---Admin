"use client";

import React from "react";
import { useCampaigns } from "@/components/campaigns/CampaignsContext";
import type { Campaign, CampaignChannel } from "@/components/campaigns/types";
import CampaignStatusBadge from "@/components/campaigns/Campaignstatusbadge";

const CHANNEL_ICON: Record<CampaignChannel, string>  = { email: "ti-mail", "in-app": "ti-device-mobile" };
const CHANNEL_LABEL: Record<CampaignChannel, string> = { email: "Email",   "in-app": "In-App"           };

const TEMPLATE_ICON: Record<string, string> = {
  announcement: "ti-speakerphone", promotional: "ti-discount",
  newsletter:   "ti-news",         reminder:    "ti-clock",
};

const STATUS_ACCENT: Record<string, string> = {
  active: "#1d4ed8", scheduled: "#111827", draft: "#9ca3af", ended: "#e5e7eb",
};

function fmt(d: string) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });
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

const CampaignCard: React.FC<{ campaign: Campaign; showStop?: boolean }> = ({ campaign: c, showStop }) => {
  const { openDetail, stopCampaign } = useCampaigns();
  return (
    <div onClick={() => openDetail(c)}
      className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-500 hover:shadow-md dark:hover:shadow-gray-900/40 transition-all cursor-pointer flex flex-col overflow-hidden">
      <div className="h-0.5 w-full flex-shrink-0" style={{ background: STATUS_ACCENT[c.status] ?? "#e5e7eb" }} />
      <div className="p-4 flex flex-col gap-3 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <div className="w-7 h-7 rounded-lg border border-gray-100 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 flex items-center justify-center flex-shrink-0 mt-0.5">
              <i className={`ti ${TEMPLATE_ICON[c.template] ?? "ti-layout"}`} style={{ fontSize: 13, color: "#6b7280" }} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-gray-900 dark:text-white truncate leading-snug">{c.title}</p>
              <p className="text-xs text-gray-400 dark:text-gray-500 truncate mt-0.5">{c.subject}</p>
            </div>
          </div>
          <div className="flex-shrink-0"><CampaignStatusBadge status={c.status} /></div>
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed line-clamp-2">{c.description}</p>
        <div className="flex items-center gap-1.5 flex-wrap">
          {c.channels.map(ch => (
            <span key={ch} className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-md border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-700">
              <i className={`ti ${CHANNEL_ICON[ch]}`} style={{ fontSize: 11 }} />{CHANNEL_LABEL[ch]}
            </span>
          ))}
          <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-md border border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-700">
            <i className="ti ti-refresh" style={{ fontSize: 10 }} />{getRecurrenceLabel(c)}
          </span>
          {c.promotion && (
            <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-md border border-blue-100 dark:border-blue-800 text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30">
              <i className="ti ti-tag" style={{ fontSize: 10 }} />{c.promotion}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 text-xs text-gray-400 dark:text-gray-500">
          <i className="ti ti-calendar" style={{ fontSize: 11 }} />{fmt(c.startDate)} — {fmt(c.endDate)}
        </div>
        <div className="flex items-center justify-between pt-2.5 border-t border-gray-100 dark:border-gray-700 mt-auto">
          <div className="flex items-center gap-4">
            <div>
              <p className="text-[10px] text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-0.5">Recipients</p>
              <p className="text-sm font-bold text-gray-800 dark:text-gray-100">{c.recipients.toLocaleString()}</p>
            </div>
            {c.openRate != null && (
              <div>
                <p className="text-[10px] text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-0.5">Open Rate</p>
                <p className="text-sm font-bold" style={{ color: c.openRate >= 50 ? "#1d4ed8" : undefined }}>
                  <span className={c.openRate < 50 ? "text-gray-700 dark:text-gray-200" : ""}>{c.openRate}%</span>
                </p>
              </div>
            )}
          </div>
          {showStop && c.status === "active" && (
            <button onClick={(e) => { e.stopPropagation(); stopCampaign(c.id); }}
              className="text-xs font-medium px-2.5 py-1 rounded-lg border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:border-gray-300 dark:hover:border-gray-500 transition-colors">
              Stop
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default CampaignCard;