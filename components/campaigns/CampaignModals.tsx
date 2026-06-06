"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import type { Campaign, CampaignPromotion, MarketingChannel, CampaignPromotionStatus } from "@/components/campaigns/types";

// ── Shared animation style ────────────────────────────────────────────────────

const ANIM = `@keyframes scaleIn { from { opacity:0; transform:scale(0.95); } to { opacity:1; transform:scale(1); } }
              @keyframes slideUp  { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }`;

// ── Helpers ───────────────────────────────────────────────────────────────────

function sanitizeText(value: string): string {
  return value.replace(/\s{2,}/g, " ").trimStart();
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-US", {
      month: "short", day: "numeric", year: "numeric",
      hour: "numeric", minute: "2-digit",
    });
  } catch { return iso; }
}

// ── Config ────────────────────────────────────────────────────────────────────

const PROMOTION_STATUS_STYLE: Record<CampaignPromotionStatus, { bg: string; color: string; label: string }> = {
  draft:     { bg: "#F1F0FF", color: "#5B51D8", label: "Draft"     },
  scheduled: { bg: "#E6F1FB", color: "#0C447C", label: "Scheduled" },
  sent:      { bg: "#EAF3DE", color: "#3B6D11", label: "Sent"      },
  failed:    { bg: "#FCEBEB", color: "#791F1F", label: "Failed"    },
  running:   { bg: "#E1F5EE", color: "#085041", label: "Running"   },
  stopped:   { bg: "#FAEEDA", color: "#633806", label: "Stopped"   },
};

const CHANNEL_ICON: Record<MarketingChannel, string> = {
  facebook:  "ti-brand-facebook",
  tiktok:    "ti-brand-tiktok",
  instagram: "ti-brand-instagram",
  email:     "ti-mail",
  "in-app":  "ti-device-mobile",
  sms:       "ti-message",
};

const CHANNEL_LABEL: Record<MarketingChannel, string> = {
  facebook:  "Facebook",
  tiktok:    "TikTok",
  instagram: "Instagram",
  email:     "Email",
  "in-app":  "In-App",
  sms:       "SMS",
};

const ALL_CHANNELS: MarketingChannel[] = ["facebook", "tiktok", "instagram", "email", "in-app", "sms"];

// ── Campaign Detail Modal ─────────────────────────────────────────────────────

export function CampaignDetailModal({
  campaign,
  promotions = [],
  onClose,
}: {
  campaign: Campaign;
  promotions?: CampaignPromotion[];
  onClose: () => void;
}) {
  const [selectedPromotion, setSelectedPromotion] = useState<CampaignPromotion | null>(null);

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") selectedPromotion ? setSelectedPromotion(null) : onClose(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onClose, selectedPromotion]);

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 px-4 py-6 overflow-y-auto"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-xl shadow-2xl overflow-hidden my-auto"
        style={{ animation: "slideUp 0.2s ease both" }}>
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
          <div className="flex-1 pr-4">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">{campaign.id}</p>
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">{campaign.title}</h3>
            {campaign.description && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{campaign.description}</p>
            )}
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex-shrink-0">
            <i className="ti ti-x" style={{ fontSize: 16 }} />
          </button>
        </div>

        {/* Meta */}
        <div className="px-6 py-4 grid grid-cols-2 gap-3 border-b border-gray-100 dark:border-gray-800">
          {[
            { label: "Status",     value: campaign.status },
            { label: "Created At", value: formatDate(campaign.createdAt) },
            { label: "Start Date", value: formatDate(campaign.startDate) },
            { label: "End Date",   value: formatDate(campaign.endDate) },
            { label: "Recipients", value: campaign.recipients.toLocaleString() },
            { label: "Promotions", value: `${promotions.length} promotion${promotions.length !== 1 ? "s" : ""}` },
          ].map((r) => (
            <div key={r.label}>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">{r.label}</p>
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200 capitalize">{r.value}</p>
            </div>
          ))}
        </div>

        {/* Promotions list */}
        <div className="px-6 py-4">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Promotions</p>
          {promotions.length === 0 ? (
            <p className="text-sm text-gray-400 dark:text-gray-500 py-4 text-center">No promotions yet.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {promotions.map((promo) => {
                const st = PROMOTION_STATUS_STYLE[promo.status] ?? PROMOTION_STATUS_STYLE.draft;
                return (
                  <button key={promo.id} onClick={() => setSelectedPromotion(promo)}
                    className="w-full text-left px-4 py-3 rounded-xl border border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/60 transition-colors flex items-center justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 truncate">{promo.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        {promo.channels.slice(0, 3).map((ch) => (
                          <i key={ch} className={`ti ${CHANNEL_ICON[ch]} text-gray-400`} style={{ fontSize: 12 }} />
                        ))}
                        {promo.channels.length > 3 && (
                          <span className="text-[10px] text-gray-400">+{promo.channels.length - 3}</span>
                        )}
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full flex-shrink-0"
                      style={{ background: st.bg, color: st.color }}>{st.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="px-6 pb-6">
          <button onClick={onClose} className="w-full py-2.5 text-sm font-medium rounded-xl border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Close</button>
        </div>
      </div>

      {/* Promotion detail sub-modal */}
      {selectedPromotion && (
        <PromotionDetailModal promotion={selectedPromotion} onClose={() => setSelectedPromotion(null)} />
      )}

      <style>{ANIM}</style>
    </div>,
    document.body
  );
}

// ── Promotion Detail Modal ────────────────────────────────────────────────────

export function PromotionDetailModal({ promotion, onClose }: { promotion: CampaignPromotion; onClose: () => void }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [onClose]);

  const st = PROMOTION_STATUS_STYLE[promotion.status] ?? PROMOTION_STATUS_STYLE.draft;

  return createPortal(
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/40 px-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-md shadow-2xl overflow-hidden"
        style={{ animation: "scaleIn 0.18s ease both" }}>
        <div className="flex items-start justify-between px-6 pt-6 pb-4">
          <div className="flex-1 pr-4">
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full" style={{ background: st.bg, color: st.color }}>{st.label}</span>
            <h3 className="text-base font-semibold text-gray-900 dark:text-white mt-2">{promotion.title}</h3>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <i className="ti ti-x" style={{ fontSize: 16 }} />
          </button>
        </div>

        <div className="mx-6 border-t border-gray-100 dark:border-gray-800" />

        <div className="px-6 py-4 flex flex-col gap-4">
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Message</p>
            <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{promotion.message}</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Target</p>
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200 capitalize">{promotion.targetType}</p>
            </div>
            {promotion.recipientCount !== undefined && (
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Recipients</p>
                <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{promotion.recipientCount.toLocaleString()}</p>
              </div>
            )}
            {promotion.scheduledAt && (
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Scheduled At</p>
                <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{formatDate(promotion.scheduledAt)}</p>
              </div>
            )}
            {promotion.sentAt && (
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Sent At</p>
                <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{formatDate(promotion.sentAt)}</p>
              </div>
            )}
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Created By</p>
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{promotion.createdBy}</p>
            </div>
          </div>

          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Channels</p>
            <div className="flex flex-wrap gap-2">
              {promotion.channels.map((ch) => (
                <span key={ch} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                  <i className={`ti ${CHANNEL_ICON[ch]}`} style={{ fontSize: 12 }} />
                  {CHANNEL_LABEL[ch]}
                </span>
              ))}
            </div>
          </div>

          {promotion.isRecurring && promotion.recurringDays && promotion.recurringDays.length > 0 && (
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Recurring Days</p>
              <div className="flex flex-wrap gap-1.5">
                {promotion.recurringDays.map((d) => (
                  <span key={d} className="px-2.5 py-1 text-xs font-medium rounded-lg bg-brand-50 dark:bg-brand-900/20 text-brand-700 dark:text-brand-300">{d}</span>
                ))}
              </div>
            </div>
          )}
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

// ── Delete Campaign Modal ─────────────────────────────────────────────────────

export function DeleteCampaignModal({ name, onConfirm, onCancel }: { name: string; onConfirm: () => void; onCancel: () => void }) {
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
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Delete Campaign</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-7">
          <strong className="text-gray-900 dark:text-gray-100">{name}</strong> and all its promotions will be permanently deleted.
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

// ── Edit Campaign Modal ───────────────────────────────────────────────────────

export function EditCampaignModal({ campaign, onSave, onClose }: {
  campaign: Campaign;
  onSave: (updated: Pick<Campaign, "title" | "description">) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState({ title: campaign.title, description: campaign.description ?? "" });

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onClose]);

  const inputCls = "w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition";

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 px-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-md shadow-2xl overflow-hidden"
        style={{ animation: "slideUp 0.2s ease both" }}>
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
          <h3 className="text-base font-semibold text-gray-900 dark:text-white">Edit Campaign</h3>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <i className="ti ti-x" style={{ fontSize: 16 }} />
          </button>
        </div>

        <div className="px-6 py-5 flex flex-col gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Campaign Name <span className="text-red-500">*</span></label>
            <input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: sanitizeText(e.target.value) }))}
              onBlur={(e) => setForm((f) => ({ ...f, title: e.target.value.trim() }))}
              className={inputCls} placeholder="e.g. Summer Sale 2025" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Description</label>
            <textarea value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: sanitizeText(e.target.value) }))}
              onBlur={(e) => setForm((f) => ({ ...f, description: e.target.value.trim() }))}
              rows={3} className={`${inputCls} resize-none`} placeholder="Optional campaign description" />
          </div>
        </div>

        <div className="flex gap-3 px-6 pb-6">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">Cancel</button>
          <button
            disabled={!form.title.trim()}
            onClick={() => { onSave({ title: form.title.trim(), description: form.description.trim() }); onClose(); }}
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

// ── Edit Promotion Modal ──────────────────────────────────────────────────────

export function EditPromotionModal({ promotion, onSave, onClose }: {
  promotion: CampaignPromotion;
  onSave: (updated: CampaignPromotion) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState({
    title:       promotion.title,
    message:     promotion.message,
    channels:    promotion.channels as MarketingChannel[],
    status:      promotion.status,
    scheduledAt: promotion.scheduledAt ?? "",
  });

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onClose]);

  const inputCls = "w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition";

  function toggleChannel(ch: MarketingChannel) {
    setForm((f) => ({
      ...f,
      channels: f.channels.includes(ch) ? f.channels.filter((c) => c !== ch) : [...f.channels, ch],
    }));
  }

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
            <input value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: sanitizeText(e.target.value) }))}
              onBlur={(e) => setForm((f) => ({ ...f, title: e.target.value.trim() }))}
              className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Message <span className="text-red-500">*</span></label>
            <textarea value={form.message}
              onChange={(e) => setForm((f) => ({ ...f, message: sanitizeText(e.target.value) }))}
              onBlur={(e) => setForm((f) => ({ ...f, message: e.target.value.trim() }))}
              rows={3} className={`${inputCls} resize-none`} />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">Channels <span className="text-red-500">*</span></label>
            <div className="flex flex-wrap gap-2">
              {ALL_CHANNELS.map((ch) => {
                const active = form.channels.includes(ch);
                return (
                  <button key={ch} type="button" onClick={() => toggleChannel(ch)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                      active
                        ? "bg-brand-600 border-brand-600 text-white"
                        : "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-brand-400"
                    }`}>
                    <i className={`ti ${CHANNEL_ICON[ch]}`} style={{ fontSize: 12 }} />
                    {CHANNEL_LABEL[ch]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Status</label>
              <div className="relative">
                <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as CampaignPromotionStatus }))}
                  className={`${inputCls} appearance-none pr-9 cursor-pointer`}>
                  {(Object.keys(PROMOTION_STATUS_STYLE) as CampaignPromotionStatus[]).map((s) => (
                    <option key={s} value={s}>{PROMOTION_STATUS_STYLE[s].label}</option>
                  ))}
                </select>
                <i className="ti ti-chevron-down absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 13 }} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Scheduled At</label>
              <input type="datetime-local" value={form.scheduledAt}
                onChange={(e) => setForm((f) => ({ ...f, scheduledAt: e.target.value }))}
                className={inputCls} />
            </div>
          </div>
        </div>

        <div className="flex gap-3 px-6 pb-6">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">Cancel</button>
          <button
            disabled={!form.title.trim() || !form.message.trim() || form.channels.length === 0}
            onClick={() => {
              onSave({ ...promotion, ...form, title: form.title.trim(), message: form.message.trim(), scheduledAt: form.scheduledAt || undefined });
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