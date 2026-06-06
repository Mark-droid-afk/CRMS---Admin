"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import type { SupportTicket, TicketStatus, TicketType, TicketChannel } from "@/components/types";

// ── Shared animation style ────────────────────────────────────────────────────

const ANIM = `@keyframes scaleIn { from { opacity:0; transform:scale(0.95); } to { opacity:1; transform:scale(1); } }
              @keyframes slideUp  { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }`;

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-US", {
      month: "short", day: "numeric", year: "numeric",
      hour: "numeric", minute: "2-digit",
    });
  } catch { return iso; }
}

// ── Config ────────────────────────────────────────────────────────────────────

const STATUS_CFG: Record<TicketStatus, { label: string; bg: string; color: string; dot: string }> = {
  unread:   { label: "Unread",   bg: "#EEEDFE", color: "#3C3489", dot: "#7F77DD" },
  read:     { label: "Read",     bg: "#E6F1FB", color: "#0C447C", dot: "#378ADD" },
  open:     { label: "Open",     bg: "#FAEEDA", color: "#854F0B", dot: "#EF9F27" },
  resolved: { label: "Resolved", bg: "#EAF3DE", color: "#3B6D11", dot: "#639922" },
};

const TYPE_CFG: Record<TicketType, { label: string; bg: string; color: string; icon: string }> = {
  inquiry: { label: "Inquiry", bg: "#EEEDFE", color: "#3C3489", icon: "ti-help-circle"   },
  request: { label: "Request", bg: "#EAF3DE", color: "#3B6D11", icon: "ti-clipboard"     },
  concern: { label: "Concern", bg: "#FAEEDA", color: "#854F0B", icon: "ti-alert-circle"  },
};

const CHANNEL_CFG: Record<TicketChannel, { label: string; icon: string }> = {
  email:  { label: "Email",  icon: "ti-mail"          },
  "in-app": { label: "In-App", icon: "ti-device-mobile" },
};

const AVATAR_COLORS = [
  "bg-violet-100 text-violet-700", "bg-blue-100 text-blue-700", "bg-emerald-100 text-emerald-700",
  "bg-orange-100 text-orange-700", "bg-rose-100 text-rose-700",  "bg-cyan-100 text-cyan-700",
];

// ── Ticket Detail Modal ───────────────────────────────────────────────────────

export function TicketDetailModal({ ticket, onClose, onStatusChange }: {
  ticket: SupportTicket;
  onClose: () => void;
  onStatusChange?: (id: string, status: TicketStatus) => void;
}) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onClose]);

  const st  = STATUS_CFG[ticket.status];
  const typ = TYPE_CFG[ticket.type];
  const ch  = CHANNEL_CFG[ticket.channel];
  const avatarColor = AVATAR_COLORS[ticket.avatarIndex % AVATAR_COLORS.length];

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 px-4 py-6 overflow-y-auto"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-lg shadow-2xl overflow-hidden my-auto"
        style={{ animation: "slideUp 0.2s ease both" }}>

        {/* Header */}
        <div className="flex items-start justify-between px-6 pt-6 pb-4">
          <div className="flex items-center gap-3 flex-1 pr-4">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0 ${avatarColor}`}>
              {ticket.initials}
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{ticket.id}</p>
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">{ticket.subject}</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{ticket.customerName}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex-shrink-0">
            <i className="ti ti-x" style={{ fontSize: 16 }} />
          </button>
        </div>

        <div className="mx-6 border-t border-gray-100 dark:border-gray-800" />

        {/* Meta grid */}
        <div className="px-6 py-4 grid grid-cols-2 gap-4">
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Status</p>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold" style={{ background: st.bg, color: st.color }}>
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: st.dot }} />
              {st.label}
            </span>
          </div>
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Type</p>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold" style={{ background: typ.bg, color: typ.color }}>
              <i className={`ti ${typ.icon}`} style={{ fontSize: 11 }} />{typ.label}
            </span>
          </div>
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Channel</p>
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300">
              <i className={`ti ${ch.icon} text-gray-400`} style={{ fontSize: 13 }} />{ch.label}
            </span>
          </div>
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Customer ID</p>
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">#{ticket.customerId}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Created</p>
            <p className="text-sm text-gray-700 dark:text-gray-300">{formatDate(ticket.createdAt)}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Updated</p>
            <p className="text-sm text-gray-700 dark:text-gray-300">{formatDate(ticket.updatedAt)}</p>
          </div>
        </div>

        {/* Messages preview */}
        {ticket.messages.length > 0 && (
          <>
            <div className="mx-6 border-t border-gray-100 dark:border-gray-800" />
            <div className="px-6 py-4">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">
                Messages ({ticket.messages.length})
              </p>
              <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-1">
                {ticket.messages.map((msg) => (
                  <div key={msg.id}
                    className={`px-3 py-2.5 rounded-xl text-xs leading-relaxed ${
                      msg.sender === "admin"
                        ? "bg-brand-50 dark:bg-brand-900/20 text-brand-800 dark:text-brand-200 ml-4"
                        : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 mr-4"
                    }`}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-[10px] uppercase tracking-wide opacity-70">
                        {msg.sender === "admin" ? "Agent" : ticket.customerName}
                      </span>
                      <span className="opacity-50">{formatDate(msg.timestamp)}</span>
                    </div>
                    {msg.text}
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Status change */}
        {onStatusChange && (
          <>
            <div className="mx-6 border-t border-gray-100 dark:border-gray-800" />
            <div className="px-6 py-4">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Change Status</p>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(STATUS_CFG) as TicketStatus[]).map((s) => {
                  const cfg = STATUS_CFG[s];
                  const active = ticket.status === s;
                  return (
                    <button key={s} onClick={() => onStatusChange(ticket.id, s)}
                      disabled={active}
                      className="px-3 py-1.5 rounded-full text-xs font-semibold transition-opacity disabled:opacity-100"
                      style={{ background: cfg.bg, color: cfg.color, opacity: active ? 1 : 0.5 }}>
                      {cfg.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        <div className="px-6 pb-6">
          <button onClick={onClose} className="w-full py-2.5 text-sm font-medium rounded-xl border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Close</button>
        </div>
      </div>
      <style>{ANIM}</style>
    </div>,
    document.body
  );
}

// ── Resolve Ticket Confirm Modal ──────────────────────────────────────────────

export function ResolveTicketModal({ ticketId, subject, onConfirm, onCancel }: {
  ticketId: string;
  subject: string;
  onConfirm: (id: string) => void;
  onCancel: () => void;
}) {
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
        <div className="w-12 h-12 rounded-full bg-green-50 dark:bg-green-900/20 flex items-center justify-center mb-5">
          <i className="ti ti-circle-check text-green-500" style={{ fontSize: 22 }} />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Mark as Resolved?</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-7">
          Ticket <strong className="text-gray-900 dark:text-gray-100">{ticketId}</strong> — &quot;{subject}&quot; will be marked as resolved.
        </p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-3 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
          <button onClick={() => onConfirm(ticketId)} className="flex-1 py-3 rounded-xl bg-green-500 hover:bg-green-600 text-white text-sm font-medium transition-colors">Resolve</button>
        </div>
      </div>
      <style>{ANIM}</style>
    </div>,
    document.body
  );
}

// ── Delete Ticket Modal ───────────────────────────────────────────────────────

export function DeleteTicketModal({ ticketId, subject, onConfirm, onCancel }: {
  ticketId: string;
  subject: string;
  onConfirm: (id: string) => void;
  onCancel: () => void;
}) {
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
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Delete Ticket</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-7">
          <strong className="text-gray-900 dark:text-gray-100">{ticketId}</strong> — &quot;{subject}&quot; will be permanently deleted.
        </p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-3 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
          <button onClick={() => onConfirm(ticketId)} className="flex-1 py-3 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-medium transition-colors">Delete</button>
        </div>
      </div>
      <style>{ANIM}</style>
    </div>,
    document.body
  );
}

// ── Edit Ticket Modal ─────────────────────────────────────────────────────────

export function EditTicketModal({ ticket, onSave, onClose }: {
  ticket: SupportTicket;
  onSave: (updated: SupportTicket) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState({
    subject: ticket.subject,
    type:    ticket.type,
    channel: ticket.channel,
    status:  ticket.status,
  });

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onClose]);

  const inputCls = "w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition appearance-none pr-9 cursor-pointer";

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 px-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-md shadow-2xl overflow-hidden"
        style={{ animation: "slideUp 0.2s ease both" }}>
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
          <div>
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">Edit Ticket</h3>
            <p className="text-xs text-gray-400 mt-0.5">{ticket.id}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <i className="ti ti-x" style={{ fontSize: 16 }} />
          </button>
        </div>

        <div className="px-6 py-5 flex flex-col gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Subject <span className="text-red-500">*</span></label>
            <input value={form.subject}
              onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
              onBlur={(e) => setForm((f) => ({ ...f, subject: e.target.value.trim() }))}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition" />
          </div>

          <div className="grid grid-cols-3 gap-3">
            {/* Type */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Type</label>
              <div className="relative">
                <select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as TicketType }))}
                  className={inputCls}>
                  {(Object.keys(TYPE_CFG) as TicketType[]).map((t) => (
                    <option key={t} value={t}>{TYPE_CFG[t].label}</option>
                  ))}
                </select>
                <i className="ti ti-chevron-down absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 13 }} />
              </div>
            </div>

            {/* Channel */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Channel</label>
              <div className="relative">
                <select value={form.channel} onChange={(e) => setForm((f) => ({ ...f, channel: e.target.value as TicketChannel }))}
                  className={inputCls}>
                  {(Object.keys(CHANNEL_CFG) as TicketChannel[]).map((c) => (
                    <option key={c} value={c}>{CHANNEL_CFG[c].label}</option>
                  ))}
                </select>
                <i className="ti ti-chevron-down absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 13 }} />
              </div>
            </div>

            {/* Status */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Status</label>
              <div className="relative">
                <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as TicketStatus }))}
                  className={inputCls}>
                  {(Object.keys(STATUS_CFG) as TicketStatus[]).map((s) => (
                    <option key={s} value={s}>{STATUS_CFG[s].label}</option>
                  ))}
                </select>
                <i className="ti ti-chevron-down absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 13 }} />
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-3 px-6 pb-6">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">Cancel</button>
          <button
            disabled={!form.subject.trim()}
            onClick={() => {
              onSave({ ...ticket, subject: form.subject.trim(), type: form.type, channel: form.channel, status: form.status, updatedAt: new Date().toISOString() });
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

// ── Filter / Search Ticket Modal ──────────────────────────────────────────────

export type TicketFilters = {
  status:  TicketStatus | "all";
  type:    TicketType   | "all";
  channel: TicketChannel | "all";
};

export function FilterTicketsModal({ filters, onApply, onClose }: {
  filters: TicketFilters;
  onApply: (f: TicketFilters) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState<TicketFilters>({ ...filters });

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onClose]);

  function ChipGroup<T extends string>({ label, options, value, onChange }: {
    label: string; options: { value: T; label: string }[];
    value: T; onChange: (v: T) => void;
  }) {
    return (
      <div>
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">{label}</p>
        <div className="flex flex-wrap gap-2">
          {options.map((o) => (
            <button key={o.value} type="button" onClick={() => onChange(o.value)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-full border transition-colors ${
                value === o.value
                  ? "bg-brand-600 border-brand-600 text-white"
                  : "border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-brand-400"
              }`}>
              {o.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 px-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-sm shadow-2xl overflow-hidden"
        style={{ animation: "slideUp 0.2s ease both" }}>
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
          <h3 className="text-base font-semibold text-gray-900 dark:text-white">Filter Tickets</h3>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <i className="ti ti-x" style={{ fontSize: 16 }} />
          </button>
        </div>

        <div className="px-6 py-5 flex flex-col gap-5">
          <ChipGroup
            label="Status"
            value={form.status}
            onChange={(v) => setForm((f) => ({ ...f, status: v }))}
            options={[
              { value: "all", label: "All" },
              ...Object.keys(STATUS_CFG).map((s) => ({ value: s as TicketStatus, label: STATUS_CFG[s as TicketStatus].label })),
            ]}
          />
          <ChipGroup
            label="Type"
            value={form.type}
            onChange={(v) => setForm((f) => ({ ...f, type: v }))}
            options={[
              { value: "all", label: "All" },
              ...Object.keys(TYPE_CFG).map((t) => ({ value: t as TicketType, label: TYPE_CFG[t as TicketType].label })),
            ]}
          />
          <ChipGroup
            label="Channel"
            value={form.channel}
            onChange={(v) => setForm((f) => ({ ...f, channel: v }))}
            options={[
              { value: "all", label: "All" },
              ...Object.keys(CHANNEL_CFG).map((c) => ({ value: c as TicketChannel, label: CHANNEL_CFG[c as TicketChannel].label })),
            ]}
          />
        </div>

        <div className="flex gap-3 px-6 pb-6">
          <button onClick={() => { setForm({ status: "all", type: "all", channel: "all" }); }}
            className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            Reset
          </button>
          <button onClick={() => { onApply(form); onClose(); }}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 transition-colors inline-flex items-center justify-center gap-2">
            <i className="ti ti-filter" style={{ fontSize: 14 }} />Apply filters
          </button>
        </div>
      </div>
      <style>{ANIM}</style>
    </div>,
    document.body
  );
}