"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import type { Ticket, TicketStatus, TicketPriority } from "./types"; // adjust path as needed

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

const STATUS_STYLE: Record<TicketStatus, { label: string; bg: string; color: string }> = {
  unclaimed: { label: "Unclaimed", bg: "#FEF9C3", color: "#713F12" },
  available: { label: "Available", bg: "#DCFCE7", color: "#14532D" },
  claimed:   { label: "Claimed",   bg: "#DBEAFE", color: "#1E3A5F" },
  completed: { label: "Completed", bg: "#F3F4F6", color: "#374151" },
};

const PRIORITY_STYLE: Record<TicketPriority, { label: string; bg: string; color: string; icon: string }> = {
  low:    { label: "Low",    bg: "#F3F4F6", color: "#374151", icon: "ti-arrow-down"    },
  medium: { label: "Medium", bg: "#DBEAFE", color: "#1E3A5F", icon: "ti-minus"         },
  high:   { label: "High",   bg: "#FFEDD5", color: "#7C2D12", icon: "ti-arrow-up"      },
  urgent: { label: "Urgent", bg: "#FEE2E2", color: "#7F1D1D", icon: "ti-alert-triangle" },
};

// ── Ticket Detail Modal ───────────────────────────────────────────────────────

export function AgentTicketDetailModal({ ticket, currentUserId, onClaim, onUnclaim, onClose }: {
  ticket: Ticket;
  currentUserId: string;
  onClaim?: (id: string) => void;
  onUnclaim?: (id: string) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onClose]);

  const st = STATUS_STYLE[ticket.status];
  const pr = PRIORITY_STYLE[ticket.priority];
  const isClaimedByMe = ticket.assignedTo === currentUserId;
  const isAvailable   = ticket.status === "available" || ticket.status === "unclaimed";

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 px-4 py-6 overflow-y-auto"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-lg shadow-2xl overflow-hidden my-auto"
        style={{ animation: "slideUp 0.2s ease both" }}>

        {/* Header */}
        <div className="flex items-start justify-between px-6 pt-6 pb-4">
          <div className="flex-1 pr-4">
            <div className="flex items-center gap-2 mb-1.5">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{ticket.id}</p>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: st.bg, color: st.color }}>{st.label}</span>
            </div>
            <h3 className="text-base font-semibold text-gray-900 dark:text-white leading-snug">{ticket.title}</h3>
            <p className="text-xs text-gray-400 mt-0.5">{ticket.category}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex-shrink-0">
            <i className="ti ti-x" style={{ fontSize: 16 }} />
          </button>
        </div>

        <div className="mx-6 border-t border-gray-100 dark:border-gray-800" />

        {/* Meta */}
        <div className="px-6 py-4 grid grid-cols-2 gap-4">
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Priority</p>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold" style={{ background: pr.bg, color: pr.color }}>
              <i className={`ti ${pr.icon}`} style={{ fontSize: 11 }} />{pr.label}
            </span>
          </div>
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Customer</p>
            <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{ticket.customerName}</p>
            <p className="text-xs text-gray-400">{ticket.customerEmail}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Created</p>
            <p className="text-sm text-gray-700 dark:text-gray-300">{formatDate(ticket.createdAt)}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Updated</p>
            <p className="text-sm text-gray-700 dark:text-gray-300">{formatDate(ticket.updatedAt)}</p>
          </div>
          {ticket.assignedTo && (
            <div className="col-span-2">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Assigned To</p>
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {isClaimedByMe ? "You" : ticket.assignedTo}
              </p>
            </div>
          )}
        </div>

        {/* Description */}
        <div className="mx-6 border-t border-gray-100 dark:border-gray-800" />
        <div className="px-6 py-4">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Description</p>
          <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{ticket.description}</p>
        </div>

        {/* Tags */}
        {ticket.tags && ticket.tags.length > 0 && (
          <>
            <div className="mx-6 border-t border-gray-100 dark:border-gray-800" />
            <div className="px-6 py-4">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Tags</p>
              <div className="flex flex-wrap gap-1.5">
                {ticket.tags.map((tag) => (
                  <span key={tag} className="px-2.5 py-1 text-xs font-medium rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400">
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Actions */}
        <div className="px-6 pb-6 flex gap-3">
          <button onClick={onClose} className="flex-1 py-2.5 text-sm font-medium rounded-xl border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Close</button>
          {isClaimedByMe && onUnclaim && (
            <button onClick={() => { onUnclaim(ticket.id); onClose(); }}
              className="flex-1 py-2.5 text-sm font-semibold rounded-xl border border-orange-300 dark:border-orange-700 text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-900/20 transition-colors inline-flex items-center justify-center gap-2">
              <i className="ti ti-x" style={{ fontSize: 14 }} />Unclaim
            </button>
          )}
          {isAvailable && onClaim && (
            <button onClick={() => { onClaim(ticket.id); onClose(); }}
              className="flex-1 py-2.5 text-sm font-semibold rounded-xl text-white bg-brand-600 hover:bg-brand-700 transition-colors inline-flex items-center justify-center gap-2">
              <i className="ti ti-hand-stop" style={{ fontSize: 14 }} />Claim ticket
            </button>
          )}
        </div>
      </div>
      <style>{ANIM}</style>
    </div>,
    document.body
  );
}

// ── Claim Confirm Modal ───────────────────────────────────────────────────────

export function ClaimTicketModal({ ticket, onConfirm, onCancel }: {
  ticket: Ticket;
  onConfirm: (id: string) => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onCancel]);

  const pr = PRIORITY_STYLE[ticket.priority];

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 px-4"
      onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-sm p-7 shadow-2xl"
        style={{ animation: "scaleIn 0.18s ease both" }}>
        <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center mb-5">
          <i className="ti ti-hand-stop text-blue-500" style={{ fontSize: 22 }} />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Claim this ticket?</h3>
        <div className="bg-gray-50 dark:bg-gray-800/60 rounded-xl px-4 py-3 mb-7 flex flex-col gap-1.5">
          {[
            { label: "Ticket",   value: ticket.id },
            { label: "Title",    value: ticket.title },
            { label: "Customer", value: ticket.customerName },
            { label: "Priority", value: pr.label },
          ].map((d) => (
            <div key={d.label} className="flex items-start justify-between gap-3">
              <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide flex-shrink-0">{d.label}</span>
              <span className="text-xs font-medium text-gray-700 dark:text-gray-300 text-right break-words max-w-[180px]">{d.value}</span>
            </div>
          ))}
        </div>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-3 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
          <button onClick={() => onConfirm(ticket.id)} className="flex-1 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2">
            <i className="ti ti-hand-stop" style={{ fontSize: 14 }} />Claim
          </button>
        </div>
      </div>
      <style>{ANIM}</style>
    </div>,
    document.body
  );
}

// ── Unclaim Confirm Modal ─────────────────────────────────────────────────────

export function UnclaimTicketModal({ ticket, onConfirm, onCancel }: {
  ticket: Ticket;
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
        <div className="w-12 h-12 rounded-full bg-orange-50 dark:bg-orange-900/20 flex items-center justify-center mb-5">
          <i className="ti ti-arrow-back-up text-orange-500" style={{ fontSize: 22 }} />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Unclaim ticket?</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-7">
          <strong className="text-gray-900 dark:text-gray-100">{ticket.id}</strong> — &quot;{ticket.title}&quot; will be returned to the available pool.
        </p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-3 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Keep ticket</button>
          <button onClick={() => onConfirm(ticket.id)} className="flex-1 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium transition-colors">Unclaim</button>
        </div>
      </div>
      <style>{ANIM}</style>
    </div>,
    document.body
  );
}

// ── Filter Tickets Modal ──────────────────────────────────────────────────────

export type AgentTicketFilters = {
  status:   TicketStatus | "all";
  priority: TicketPriority | "all";
  category: string;
};

export function FilterAgentTicketsModal({ filters, categories, onApply, onClose }: {
  filters: AgentTicketFilters;
  categories: string[];
  onApply: (f: AgentTicketFilters) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState<AgentTicketFilters>({ ...filters });

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onClose]);

  function ChipRow<T extends string>({ label, options, value, onChange }: {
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
          <ChipRow
            label="Status"
            value={form.status}
            onChange={(v) => setForm((f) => ({ ...f, status: v }))}
            options={[
              { value: "all", label: "All" },
              ...Object.keys(STATUS_STYLE).map((s) => ({ value: s as TicketStatus, label: STATUS_STYLE[s as TicketStatus].label })),
            ]}
          />
          <ChipRow
            label="Priority"
            value={form.priority}
            onChange={(v) => setForm((f) => ({ ...f, priority: v }))}
            options={[
              { value: "all", label: "All" },
              ...Object.keys(PRIORITY_STYLE).map((p) => ({ value: p as TicketPriority, label: PRIORITY_STYLE[p as TicketPriority].label })),
            ]}
          />
          {categories.length > 0 && (
            <ChipRow
              label="Category"
              value={form.category}
              onChange={(v) => setForm((f) => ({ ...f, category: v }))}
              options={[
                { value: "all", label: "All" },
                ...categories.map((c) => ({ value: c, label: c })),
              ]}
            />
          )}
        </div>

        <div className="flex gap-3 px-6 pb-6">
          <button onClick={() => setForm({ status: "all", priority: "all", category: "all" })}
            className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            Reset
          </button>
          <button onClick={() => { onApply(form); onClose(); }}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 transition-colors inline-flex items-center justify-center gap-2">
            <i className="ti ti-filter" style={{ fontSize: 14 }} />Apply
          </button>
        </div>
      </div>
      <style>{ANIM}</style>
    </div>,
    document.body
  );
}