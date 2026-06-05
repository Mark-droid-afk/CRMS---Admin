"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import type { SupportTicket, TicketStatus, TicketType, TicketChannel, TicketMessage } from "@/components/types";
import { MOCK_TICKETS, AVATAR_STYLES } from "@/components/data";
import { SupportSkeleton } from "@/components/LoadingScreen";

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-PH", { hour: "2-digit", minute: "2-digit" });
}
function formatDate(iso: string) {
  const d = new Date(iso);
  const diff = Math.floor((Date.now() - d.getTime()) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return d.toLocaleDateString("en-PH", { month: "short", day: "numeric" });
}
function genId() { return Math.random().toString(36).slice(2, 10); }
function getInitials(name: string) {
  return name.trim().split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);
}

const STATUS_CFG: Record<TicketStatus, { label: string; bg: string; color: string; dot: string }> = {
  unread:   { label: "Unread",   bg: "#EEEDFE", color: "#3C3489", dot: "#7F77DD" },
  read:     { label: "Read",     bg: "#E6F1FB", color: "#0C447C", dot: "#378ADD" },
  open:     { label: "Open",     bg: "#FAEEDA", color: "#854F0B", dot: "#EF9F27" },
  resolved: { label: "Resolved", bg: "#EAF3DE", color: "#3B6D11", dot: "#639922" },
};
const TYPE_CFG: Record<TicketType, { label: string; bg: string; color: string }> = {
  inquiry: { label: "Inquiry", bg: "#EEEDFE", color: "#3C3489" },
  request: { label: "Request", bg: "#EAF3DE", color: "#3B6D11" },
  concern: { label: "Concern", bg: "#FAEEDA", color: "#854F0B" },
};

type ChannelFilter = "all" | "email" | "in-app";
type GroupFilter   = "all" | "open" | "resolved" | "unread" | "read";

// Attachment stored on the message for rendering
type MsgAttachment = { id: string; name: string; type: "image" | "file"; dataUrl: string };

// Extended message type with optional attachments
type TicketMessageExt = TicketMessage & { attachments?: MsgAttachment[] };

/* ── Avatar ─────────────────────────────────────────────────────────────── */
function Avatar({ initials, index, size = 36 }: { initials: string; index: number; size?: number }) {
  const s = AVATAR_STYLES[index % AVATAR_STYLES.length];
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%",
      background: s.bg, color: s.color, flexShrink: 0,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: size * 0.33, fontWeight: 700, letterSpacing: "-0.02em",
    }}>{initials}</div>
  );
}

/* ── Ticket list item ───────────────────────────────────────────────────── */
function TicketItem({ ticket, selected, onClick }: { ticket: SupportTicket; selected: boolean; onClick: () => void }) {
  const last   = ticket.messages[ticket.messages.length - 1];
  const cfg    = STATUS_CFG[ticket.status];
  const unread = ticket.messages.filter((m) => !m.read && m.sender === "customer").length;
  const bold   = ticket.status === "unread";

  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-4 sm:px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex gap-3 items-start transition-colors duration-100 ${
        selected
          ? "bg-brand-50 dark:bg-brand-900/20 border-l-[3px] border-l-brand-500"
          : "hover:bg-gray-50 dark:hover:bg-gray-800/50 border-l-[3px] border-l-transparent"
      }`}
    >
      <div className="relative flex-shrink-0 mt-0.5">
        <Avatar initials={ticket.initials} index={ticket.avatarIndex} size={44} />
        {bold && <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-brand-500 border-2 border-white dark:border-gray-900" />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 mb-0.5">
          <span className={`text-sm truncate ${bold ? "font-bold text-gray-900 dark:text-white" : "font-semibold text-gray-700 dark:text-gray-200"}`}>
            {ticket.customerName}
          </span>
          <span className="text-[11px] text-gray-400 dark:text-gray-500 flex-shrink-0">{formatDate(ticket.updatedAt)}</span>
        </div>
        <p className={`text-xs truncate mb-1.5 ${bold ? "font-semibold text-gray-700 dark:text-gray-200" : "text-gray-500 dark:text-gray-400"}`}>
          {ticket.subject}
        </p>
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] text-gray-400 dark:text-gray-500 truncate">
            {last.sender === "admin" && <span className="font-medium">You: </span>}
            {last.text.slice(0, 50)}{last.text.length > 50 ? "…" : ""}
          </p>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {unread > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-brand-500 text-white text-[10px] font-bold flex items-center justify-center">{unread}</span>
            )}
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap"
              style={{ background: cfg.bg, color: cfg.color }}>{cfg.label}</span>
          </div>
        </div>
      </div>
    </button>
  );
}

/* ── Message bubble ─────────────────────────────────────────────────────── */
function MessageBubble({ msg }: { msg: TicketMessageExt }) {
  const isAdmin = msg.sender === "admin";
  const hasText = msg.text.trim().length > 0;
  const atts    = msg.attachments ?? [];

  return (
    <div className={`flex gap-3 ${isAdmin ? "flex-row-reverse items-end" : "flex-row"}`}>
      <div className={`max-w-[85%] sm:max-w-[72%] flex flex-col gap-1.5 ${isAdmin ? "items-end" : "items-start"}`}>

        {/* Text bubble */}
        {hasText && (
          <div className={`px-3 sm:px-4 py-2.5 sm:py-3 text-sm leading-relaxed flex items-start gap-2.5 ${
            isAdmin
              ? "bg-brand-500 text-white rounded-2xl rounded-br-sm"
              : "bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-100 rounded-2xl rounded-bl-sm"
          }`}>
            {isAdmin && <i className="ti ti-headset flex-shrink-0 mt-0.5" style={{ fontSize: 14, opacity: 0.85 }} />}
            <span>{msg.text}</span>
          </div>
        )}

        {/* Attachment bubbles */}
        {atts.map((a) => (
          a.type === "image" ? (
            <div key={a.id} className={`rounded-2xl overflow-hidden border border-white/20 shadow-sm ${isAdmin ? "rounded-br-sm" : "rounded-bl-sm"}`}
              style={{ maxWidth: 220 }}>
              <img src={a.dataUrl} alt={a.name} className="block w-full h-auto object-cover" style={{ maxHeight: 180 }} />
            </div>
          ) : (
            <div key={a.id} className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-sm font-medium shadow-sm ${
              isAdmin
                ? "bg-brand-600 text-white rounded-br-sm"
                : "bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 rounded-bl-sm"
            }`}>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${isAdmin ? "bg-white/20" : "bg-gray-100 dark:bg-gray-700"}`}>
                <i className="ti ti-file-description" style={{ fontSize: 15, color: isAdmin ? "#fff" : "#6b7280" }} />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold max-w-[130px]">{a.name}</p>
                <p className={`text-[10px] mt-0.5 ${isAdmin ? "text-white/60" : "text-gray-400"}`}>Attachment</p>
              </div>
            </div>
          )
        ))}

        <span className="text-[10px] text-gray-400 dark:text-gray-500 px-1 flex items-center gap-1">
          {formatTime(msg.timestamp)}
          {isAdmin && (
            <i className={`ti ${msg.read ? "ti-checks" : "ti-check"}`}
              style={{ fontSize: 11, color: msg.read ? "#465fff" : undefined }} />
          )}
        </span>
      </div>
    </div>
  );
}

/* ── New Ticket Modal ───────────────────────────────────────────────────── */
function NewTicketModal({ onClose, onSubmit }: {
  onClose: () => void;
  onSubmit: (data: { customerName: string; subject: string; type: TicketType; message: string; channel: TicketChannel }) => void;
}) {
  const [customerName, setCustomerName] = useState("");
  const [subject, setSubject]           = useState("");
  const [type, setType]                 = useState<TicketType>("inquiry");
  const [message, setMessage]           = useState("");
  const [channel, setChannel]           = useState<TicketChannel>("in-app");
  const [submitted, setSubmitted]       = useState(false);
  const firstInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { firstInputRef.current?.focus(); }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const canSubmit = customerName.trim() && subject.trim() && message.trim();

  function handleSubmit() {
    if (!canSubmit) return;
    setSubmitted(true);
    setTimeout(() => {
      onSubmit({ customerName: customerName.trim(), subject: subject.trim(), type, message: message.trim(), channel });
      onClose();
    }, 900);
  }

  const typeOptions: { value: TicketType; label: string; icon: string }[] = [
    { value: "inquiry", label: "Inquiry", icon: "ti-help-circle" },
    { value: "request", label: "Request", icon: "ti-file-text" },
    { value: "concern", label: "Concern", icon: "ti-alert-circle" },
  ];

  const isDark = typeof document !== "undefined"
    ? document.documentElement.classList.contains("dark")
    : false;

  return createPortal(
    <div className={isDark ? "dark" : ""}>
      <div
        className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4"
        style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(4px)", animation: "backdropIn 0.2s ease both" }}
        onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      >
        <div
          className="w-full sm:max-w-lg bg-white dark:bg-gray-900 sm:rounded-2xl rounded-t-2xl shadow-2xl flex flex-col overflow-hidden max-h-[95dvh] sm:max-h-[90vh]"
          style={{ animation: "modalIn 0.22s cubic-bezier(0.34,1.56,0.64,1) both" }}
        >
          <div className="flex justify-center pt-3 sm:hidden">
            <div className="w-8 h-1 rounded-full bg-gray-200 dark:bg-gray-700" />
          </div>

          <div className="flex items-center justify-between px-5 sm:px-6 py-4 sm:py-5 border-b border-gray-100 dark:border-gray-800">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-brand-50 dark:bg-brand-900/30 flex items-center justify-center">
                <i className="ti ti-ticket text-brand-500" style={{ fontSize: 18 }} />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-900 dark:text-white">New Ticket</h2>
                <p className="text-xs text-gray-400 dark:text-gray-500">Create a new support ticket</p>
              </div>
            </div>
            <button onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-xl text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-600 dark:hover:text-gray-300 transition-colors">
              <i className="ti ti-x" style={{ fontSize: 16 }} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">
                Customer Name <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <i className="ti ti-user absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" style={{ fontSize: 14 }} />
                <input ref={firstInputRef} type="text" placeholder="Full name" value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-800 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-brand-500/25 focus:border-brand-400 transition-all" />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">
                Subject <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <i className="ti ti-message-dots absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" style={{ fontSize: 14 }} />
                <input type="text" placeholder="Briefly describe the issue" value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-800 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-brand-500/25 focus:border-brand-400 transition-all" />
              </div>
            </div>

            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">Type</label>
                <div className="grid grid-cols-3 gap-2">
                  {typeOptions.map((opt) => (
                    <button key={opt.value} onClick={() => setType(opt.value)}
                      className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-2.5 rounded-xl border text-xs font-semibold transition-all"
                      style={
                        type === opt.value
                          ? { background: TYPE_CFG[opt.value].bg, borderColor: TYPE_CFG[opt.value].color + "80", color: TYPE_CFG[opt.value].color }
                          : { borderColor: isDark ? "#374151" : "#e5e7eb", color: isDark ? "#6b7280" : "#9ca3af", background: "transparent" }
                      }>
                      <i className={`ti ${opt.icon} flex-shrink-0`} style={{ fontSize: 14 }} />
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">Channel</label>
                <div className="grid grid-cols-2 gap-2">
                  {(["in-app", "email"] as const).map((ch) => (
                    <button key={ch} onClick={() => setChannel(ch)}
                      className="flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-all"
                      style={
                        channel === ch
                          ? { background: "#EEEDFE", borderColor: "#7F77DD80", color: "#3C3489" }
                          : { borderColor: isDark ? "#374151" : "#e5e7eb", color: isDark ? "#6b7280" : "#9ca3af", background: "transparent" }
                      }>
                      <i className={`ti ${ch === "email" ? "ti-mail" : "ti-device-mobile"} flex-shrink-0`} style={{ fontSize: 14 }} />
                      {ch === "in-app" ? "In-app" : "Email"}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">
                Message <span className="text-red-400">*</span>
              </label>
              <textarea rows={4} placeholder="Describe the issue in detail…" value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-4 py-3 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-800 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-brand-500/25 focus:border-brand-400 resize-none leading-relaxed transition-all" />
            </div>
          </div>

          <div className="px-5 sm:px-6 py-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between gap-3">
            <p className="text-xs text-gray-400 dark:text-gray-500">
              <span className="text-red-400">*</span> Required
            </p>
            <div className="flex items-center gap-2.5">
              <button onClick={onClose}
                className="px-4 py-2 text-sm font-semibold rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                Cancel
              </button>
              <button onClick={handleSubmit} disabled={!canSubmit || submitted}
                className="flex items-center gap-2 px-4 sm:px-5 py-2 text-sm font-semibold rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-all shadow-sm">
                {submitted ? (
                  <><i className="ti ti-circle-check" style={{ fontSize: 15 }} /><span className="hidden sm:inline">Ticket Created!</span><span className="sm:hidden">Created!</span></>
                ) : (
                  <><i className="ti ti-send" style={{ fontSize: 14 }} /><span className="hidden sm:inline">Create Ticket</span><span className="sm:hidden">Create</span></>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
      <style>{`
        @keyframes backdropIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes modalIn { from { opacity: 0; transform: scale(0.92) translateY(12px); } to { opacity: 1; transform: scale(1) translateY(0); } }
      `}</style>
    </div>,
    document.body
  );
}

/* ── Search overlay ─────────────────────────────────────────────────────── */
function SearchOverlay({
  searchQuery, setSearchQuery, statusFilter, setStatusFilter,
  channelFilter, setChannelFilter, onClose, recentSearches, allTickets, onSelectTicket,
}: {
  searchQuery: string; setSearchQuery: (v: string) => void;
  statusFilter: TicketStatus | "all"; setStatusFilter: (v: TicketStatus | "all") => void;
  channelFilter: ChannelFilter; setChannelFilter: (v: ChannelFilter) => void;
  onClose: () => void; recentSearches: string[];
  allTickets: SupportTicket[]; onSelectTicket: (id: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { inputRef.current?.focus(); }, []);

  const hasFilters = statusFilter !== "all" || channelFilter !== "all" || searchQuery !== "";
  function clearAll() { setSearchQuery(""); setStatusFilter("all"); setChannelFilter("all"); }

  const results = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return allTickets.filter((t) =>
      t.customerName.toLowerCase().includes(q) || t.subject.toLowerCase().includes(q) ||
      t.id.toLowerCase().includes(q) || t.messages.some((m) => m.text.toLowerCase().includes(q))
    );
  }, [searchQuery, allTickets]);

  return (
    <div className="absolute inset-0 z-50 bg-white dark:bg-gray-900 flex flex-col" style={{ borderRadius: "inherit" }}>
      <div className="flex items-center gap-2 px-3 sm:px-4 py-3 border-b border-gray-100 dark:border-gray-800">
        <button onClick={onClose}
          className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 flex-shrink-0 transition-colors">
          <i className="ti ti-chevron-left" style={{ fontSize: 17 }} />
        </button>
        <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 focus-within:border-brand-400 focus-within:ring-2 focus-within:ring-brand-500/20 transition-all min-w-0">
          <i className="ti ti-search text-gray-400 flex-shrink-0" style={{ fontSize: 15 }} />
          <input ref={inputRef} type="text" placeholder="Search tickets…" value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 text-sm bg-transparent border-none outline-none text-gray-800 dark:text-white placeholder-gray-400 min-w-0" />
          {searchQuery && (
            <button onClick={() => setSearchQuery("")} className="text-gray-400 hover:text-gray-600 flex-shrink-0 transition-colors">
              <i className="ti ti-x" style={{ fontSize: 13 }} />
            </button>
          )}
          {hasFilters && (
            <button onClick={clearAll}
              className="text-xs font-semibold text-brand-500 hover:text-brand-600 whitespace-nowrap flex-shrink-0 pl-1 border-l border-gray-200 dark:border-gray-600 ml-1 transition-colors">
              Clear
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 px-3 sm:px-4 py-2.5 border-b border-gray-100 dark:border-gray-800 overflow-x-auto">
        {[
          { value: statusFilter, onChange: (v: string) => setStatusFilter(v as TicketStatus | "all"),
            options: [["all","Status"],["unread","Unread"],["read","Read"],["open","Open"],["resolved","Resolved"]], active: statusFilter !== "all" },
          { value: channelFilter, onChange: (v: string) => setChannelFilter(v as ChannelFilter),
            options: [["all","Channel"],["email","Email"],["in-app","In-app"]], active: channelFilter !== "all" },
        ].map((sel, i) => (
          <div key={i} className="relative flex-shrink-0">
            <select value={sel.value} onChange={(e) => sel.onChange(e.target.value)}
              className={`text-xs font-semibold pl-3 pr-6 py-1.5 rounded-lg border cursor-pointer outline-none appearance-none transition-colors ${
                sel.active ? "border-brand-400 bg-brand-50 dark:bg-brand-900/20 text-brand-600" : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300"
              }`}>
              {sel.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <i className="ti ti-chevron-down absolute right-1.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 10 }} />
          </div>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto">
        {searchQuery.trim() ? (
          results.length > 0 ? (
            <>
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider px-4 sm:px-5 pt-3 pb-1">
                {results.length} result{results.length !== 1 ? "s" : ""}
              </p>
              {results.map((t) => {
                const cfg = STATUS_CFG[t.status];
                const last = t.messages[t.messages.length - 1];
                return (
                  <button key={t.id} onClick={() => { onSelectTicket(t.id); onClose(); }}
                    className="w-full text-left px-4 sm:px-5 py-3.5 hover:bg-gray-50 dark:hover:bg-gray-800 border-b border-gray-100 dark:border-gray-800 flex gap-3 items-start transition-colors">
                    <Avatar initials={t.initials} index={t.avatarIndex} size={38} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-gray-800 dark:text-white truncate">{t.customerName}</span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap flex-shrink-0"
                          style={{ background: cfg.bg, color: cfg.color }}>{cfg.label}</span>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">{t.subject}</p>
                      <p className="text-[11px] text-gray-400 dark:text-gray-500 truncate mt-0.5">
                        {last.text.slice(0, 55)}{last.text.length > 55 ? "…" : ""}
                      </p>
                    </div>
                  </button>
                );
              })}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-40 gap-2 text-center px-6">
              <i className="ti ti-search-off text-gray-300 dark:text-gray-600" style={{ fontSize: 30 }} />
              <p className="text-sm text-gray-400 dark:text-gray-500">No results for <span className="font-semibold">"{searchQuery}"</span></p>
            </div>
          )
        ) : recentSearches.length > 0 ? (
          <div className="px-3 sm:px-4 py-3">
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider px-1 mb-2">Search history</p>
            {recentSearches.map((s, i) => (
              <button key={i} onClick={() => setSearchQuery(s)}
                className="w-full flex items-center gap-2.5 px-2 py-2.5 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg transition-colors text-left">
                <i className="ti ti-search text-gray-400 flex-shrink-0" style={{ fontSize: 13 }} />
                {s}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════ */

interface ViewSupportProps {
  initialCustomerId?: number;
}

type PendingAttachment = { id: string; file: File; previewUrl: string; type: "image" | "file" };

export default function ViewSupport({ initialCustomerId }: ViewSupportProps) {
  const [tickets, setTickets]               = useState<SupportTicket[]>(MOCK_TICKETS);
  const [selectedId, setSelectedId]         = useState<string | null>(null);
  const [reply, setReply]                   = useState("");
  const [groupFilter, setGroupFilter]       = useState<GroupFilter>("all");
  const [statusFilter, setStatusFilter]     = useState<TicketStatus | "all">("all");
  const [channelFilter, setChannelFilter]   = useState<ChannelFilter>("all");
  const [searchQuery, setSearchQuery]       = useState("");
  const [isOnline]                          = useState(true);
  const [showSearch, setShowSearch]         = useState(false);
  const [showNewTicket, setShowNewTicket]   = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const [isLoading, setIsLoading]           = useState(true);
  const [attachments, setAttachments]       = useState<PendingAttachment[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef       = useRef<HTMLTextAreaElement>(null);
  const fileInputRef   = useRef<HTMLInputElement>(null);

  const selectedTicket = useMemo(
    () => tickets.find((t) => t.id === selectedId) ?? null,
    [tickets, selectedId]
  );

  useEffect(() => {
    const t = setTimeout(() => setIsLoading(false), 800);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!initialCustomerId) return;
    const match = MOCK_TICKETS.find((t) => t.customerId === initialCustomerId);
    if (match) { setSelectedId(match.id); setMobileShowThread(true); }
  }, [initialCustomerId]);

  useEffect(() => {
    if (!selectedId) return;
    setTickets((prev) =>
      prev.map((t) => {
        if (t.id !== selectedId) return t;
        if (!t.messages.some((m) => !m.read && m.sender === "customer")) return t;
        return {
          ...t,
          status: t.status === "unread" ? "read" : t.status,
          messages: t.messages.map((m) => m.sender === "customer" ? { ...m, read: true } : m),
        };
      })
    );
  }, [selectedId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [selectedTicket?.messages.length]);

  // Clear pending attachments when switching tickets
  useEffect(() => {
    attachments.forEach((a) => { if (a.previewUrl) URL.revokeObjectURL(a.previewUrl); });
    setAttachments([]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const counts = useMemo(() => {
    const c = { total: tickets.length, unread: 0, open: 0, resolved: 0 };
    tickets.forEach((t) => {
      if (t.status === "unread")   c.unread++;
      if (t.status === "open")     c.open++;
      if (t.status === "resolved") c.resolved++;
    });
    return c;
  }, [tickets]);

  const filteredTickets = useMemo(
    () => tickets.filter((t) => {
      if (groupFilter === "open"     && t.status === "resolved") return false;
      if (groupFilter === "resolved" && t.status !== "resolved") return false;
      if (groupFilter === "unread"   && t.status !== "unread")   return false;
      if (groupFilter === "read"     && t.status !== "read")     return false;
      if (statusFilter !== "all" && t.status !== statusFilter)   return false;
      return true;
    }),
    [tickets, groupFilter, statusFilter]
  );

  function handleAttach(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    const mapped: PendingAttachment[] = files.map((file) => ({
      id: genId(),
      file,
      previewUrl: file.type.startsWith("image/") ? URL.createObjectURL(file) : "",
      type: file.type.startsWith("image/") ? "image" : "file",
    }));
    setAttachments((prev) => [...prev, ...mapped].slice(0, 5));
    e.target.value = "";
  }

  function handleRemoveAttachment(id: string) {
    setAttachments((prev) => {
      const found = prev.find((a) => a.id === id);
      if (found?.previewUrl) URL.revokeObjectURL(found.previewUrl);
      return prev.filter((a) => a.id !== id);
    });
  }

  async function handleSend() {
    if ((!reply.trim() && attachments.length === 0) || !selectedId) return;
    const now = new Date().toISOString();

    // Convert pending attachments to base64 data URLs for persistent rendering
    const msgAttachments: MsgAttachment[] = await Promise.all(
      attachments.map((a) =>
        new Promise<MsgAttachment>((resolve) => {
          if (a.type === "image") {
            // Already have an object URL — convert to data URL for persistence
            const reader = new FileReader();
            reader.onload = () => resolve({ id: a.id, name: a.file.name, type: "image", dataUrl: reader.result as string });
            reader.readAsDataURL(a.file);
          } else {
            resolve({ id: a.id, name: a.file.name, type: "file", dataUrl: "" });
          }
        })
      )
    );

    const msg: TicketMessageExt = {
      id: genId(),
      sender: "admin",
      text: reply.trim(),
      timestamp: now,
      read: false,
      attachments: msgAttachments.length > 0 ? msgAttachments : undefined,
    };

    setTickets((prev) =>
      prev.map((t) => t.id === selectedId ? { ...t, messages: [...t.messages, msg], updatedAt: now } : t)
    );

    setReply("");
    attachments.forEach((a) => { if (a.previewUrl) URL.revokeObjectURL(a.previewUrl); });
    setAttachments([]);
    inputRef.current?.focus();
  }

  function handleStatusChange(id: string, status: TicketStatus) {
    setTickets((prev) =>
      prev.map((t) => t.id === id ? { ...t, status, updatedAt: new Date().toISOString() } : t)
    );
  }

  function handleKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  }

  function handleCloseSearch() {
    if (searchQuery.trim() && !recentSearches.includes(searchQuery.trim())) {
      setRecentSearches((prev) => [searchQuery.trim(), ...prev].slice(0, 5));
    }
    setShowSearch(false);
  }

  function handleSelectTicket(id: string) { setSelectedId(id); setMobileShowThread(true); }
  function handleMobileBack() { setMobileShowThread(false); setSelectedId(null); }

  function handleCreateTicket(data: { customerName: string; subject: string; type: TicketType; message: string; channel: TicketChannel }) {
    const now      = new Date().toISOString();
    const newId    = `TKT-${String(tickets.length + 1).padStart(3, "0")}`;
    const initials = getInitials(data.customerName);
    const newTicket: SupportTicket = {
      id: newId, customerId: 0, customerName: data.customerName, initials,
      avatarIndex: tickets.length % AVATAR_STYLES.length,
      subject: data.subject, type: data.type, channel: data.channel,
      status: "unread", createdAt: now, updatedAt: now,
      messages: [{ id: genId(), sender: "customer", text: data.message, timestamp: now, read: false }],
    };
    setTickets((prev) => [newTicket, ...prev]);
    handleSelectTicket(newId);
  }

  const statCards = [
    { label: "Total",    value: counts.total,    icon: "ti-ticket",       bg: "#EEEDFE", color: "#3C3489", iconBg: "#dddcfd" },
    { label: "Unread",   value: counts.unread,   icon: "ti-mail-opened",  bg: "#FEF3C7", color: "#92400E", iconBg: "#fde68a" },
    { label: "Open",     value: counts.open,     icon: "ti-circle-dot",   bg: "#FAEEDA", color: "#854F0B", iconBg: "#fcd9a0" },
    { label: "Resolved", value: counts.resolved, icon: "ti-circle-check", bg: "#EAF3DE", color: "#3B6D11", iconBg: "#c6e9a0" },
  ];

  if (isLoading) {
    return (
      <div className="p-4 sm:p-6 w-full">
        <SupportSkeleton />
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full" style={{ animation: "tabFadeIn 0.25s ease both" }}>

      {showNewTicket && (
        <NewTicketModal onClose={() => setShowNewTicket(false)} onSubmit={handleCreateTicket} />
      )}

      {/* ── page header ── */}
      <div className="mb-4 sm:mb-5 flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white/90">Support & Services</h1>
          <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm text-gray-500 dark:text-gray-400">
            Manage customer conversations and tickets.
          </p>
        </div>
        <button onClick={() => setShowNewTicket(true)}
          className="flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 active:scale-95 text-white text-sm font-semibold transition-all flex-shrink-0 shadow-sm">
          <i className="ti ti-plus" style={{ fontSize: 15 }} />
          <span className="hidden sm:inline">New Ticket</span>
          <span className="sm:hidden">New</span>
        </button>
      </div>

      {/* ── stat cards ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-5">
        {statCards.map((s) => (
          <div key={s.label}
            className="rounded-xl sm:rounded-2xl px-4 sm:px-5 py-3 sm:py-4 flex items-center gap-3 sm:gap-4 border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-9 sm:w-11 h-9 sm:h-11 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: s.iconBg }}>
              <i className={`ti ${s.icon}`} style={{ fontSize: 18, color: s.color }} />
            </div>
            <div className="min-w-0">
              <p className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white leading-tight">{s.value}</p>
              <p className="text-[11px] sm:text-xs text-gray-400 dark:text-gray-500 truncate mt-0.5">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── messenger panel ── */}
      <div
        className="flex border border-gray-200 dark:border-gray-700 rounded-xl sm:rounded-2xl overflow-hidden bg-white dark:bg-gray-900 shadow-sm relative"
        style={{ height: "calc(100dvh - 280px)", minHeight: 460 }}
      >
        {/* ════════ LEFT PANEL ════════ */}
        <div className={`flex-shrink-0 flex flex-col border-r border-gray-200 dark:border-gray-700 relative w-full md:w-[300px] lg:w-[360px] ${mobileShowThread ? "hidden md:flex" : "flex"}`}>
          {showSearch && (
            <SearchOverlay
              searchQuery={searchQuery} setSearchQuery={setSearchQuery}
              statusFilter={statusFilter} setStatusFilter={setStatusFilter}
              channelFilter={channelFilter} setChannelFilter={setChannelFilter}
              onClose={handleCloseSearch} recentSearches={recentSearches} allTickets={tickets}
              onSelectTicket={(id) => { handleSelectTicket(id); setShowSearch(false); }}
            />
          )}

          {/* inbox header */}
          <div className="px-4 sm:px-5 py-3 sm:py-3.5 border-b border-gray-100 dark:border-gray-800 flex items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-2 flex-shrink-0">
              <div className="relative flex-shrink-0">
                <img src="https://i.pravatar.cc/150?img=12" alt="Staff"
                  style={{ width: 32, height: 32, borderRadius: "50%", border: "2px solid #e5e7eb", objectFit: "cover", display: "block" }} />
                {isOnline && (
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-green-500 border-2 border-white dark:border-gray-900"
                    style={{ transform: "translate(25%, 25%)" }} />
                )}
              </div>
              <span className="text-sm font-bold text-gray-800 dark:text-gray-100 whitespace-nowrap">Inbox</span>
            </div>

            <div className="relative flex-shrink-0">
              <select value={groupFilter} onChange={(e) => setGroupFilter(e.target.value as GroupFilter)}
                className={`text-xs font-semibold pl-2.5 sm:pl-3 pr-5 sm:pr-6 py-1.5 rounded-lg border cursor-pointer outline-none appearance-none transition-colors ${
                  groupFilter !== "all"
                    ? "border-brand-400 bg-brand-50 dark:bg-brand-900/20 text-brand-600"
                    : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300"
                }`}>
                <option value="all">All</option>
                <option value="open">Open</option>
                <option value="resolved">Resolved</option>
                <option value="unread">Unread</option>
                <option value="read">Read</option>
              </select>
              <i className="ti ti-chevron-down absolute right-1.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 10 }} />
            </div>

            <div className="flex-1" />

            <button onClick={() => setShowSearch(true)}
              className="w-8 h-8 flex items-center justify-center rounded-xl text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex-shrink-0">
              <i className="ti ti-search" style={{ fontSize: 17 }} />
            </button>
          </div>

          {/* ticket list */}
          <div className="flex-1 overflow-y-auto">
            {filteredTickets.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-2 px-4 text-center">
                <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                  <i className="ti ti-circle-check text-green-500" style={{ fontSize: 22 }} />
                </div>
                <p className="text-sm font-semibold text-gray-400 dark:text-gray-500">All clear!</p>
              </div>
            ) : (
              filteredTickets.map((t) => (
                <TicketItem key={t.id} ticket={t} selected={t.id === selectedId} onClick={() => handleSelectTicket(t.id)} />
              ))
            )}
          </div>
        </div>

        {/* ════════ RIGHT PANEL ════════ */}
        <div className={`flex-1 flex flex-col min-w-0 ${mobileShowThread ? "flex" : "hidden md:flex"}`}>
          {selectedTicket ? (
            <>
              {/* thread header */}
              <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between gap-3 flex-shrink-0">
                <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
                  <button onClick={handleMobileBack}
                    className="md:hidden w-8 h-8 flex items-center justify-center rounded-xl text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex-shrink-0 -ml-1"
                    aria-label="Back to conversations">
                    <i className="ti ti-chevron-left" style={{ fontSize: 18 }} />
                  </button>
                  <Avatar initials={selectedTicket.initials} index={selectedTicket.avatarIndex} size={40} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm sm:text-base font-bold text-gray-900 dark:text-white truncate">{selectedTicket.customerName}</span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full hidden sm:inline-block"
                        style={{ background: TYPE_CFG[selectedTicket.type].bg, color: TYPE_CFG[selectedTicket.type].color }}>
                        {TYPE_CFG[selectedTicket.type].label}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 truncate">{selectedTicket.subject}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-xs text-gray-400 font-mono hidden lg:block">#{selectedTicket.id}</span>
                  <select value={selectedTicket.status}
                    onChange={(e) => handleStatusChange(selectedTicket.id, e.target.value as TicketStatus)}
                    className="text-[11px] font-semibold px-2 sm:px-3 py-1.5 rounded-full border-none cursor-pointer outline-none"
                    style={{ background: STATUS_CFG[selectedTicket.status].bg, color: STATUS_CFG[selectedTicket.status].color, appearance: "auto" }}>
                    <option value="unread">Unread</option>
                    <option value="read">Read</option>
                    <option value="open">Open</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </div>
              </div>

              {/* messages */}
              <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-4 sm:py-6 flex flex-col gap-4 bg-gray-50/60 dark:bg-gray-950/30">
                <div className="flex items-center gap-3 my-1">
                  <div className="flex-1 h-px bg-gray-100 dark:bg-gray-800" />
                  <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">{formatDate(selectedTicket.createdAt)}</span>
                  <div className="flex-1 h-px bg-gray-100 dark:bg-gray-800" />
                </div>
                {(selectedTicket.messages as TicketMessageExt[]).map((msg) => (
                  <MessageBubble key={msg.id} msg={msg} />
                ))}
                <div ref={messagesEndRef} />
              </div>

              {/* reply box */}
              <div className="px-3 sm:px-6 py-3 sm:py-4 border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 flex-shrink-0">
                {selectedTicket.status === "resolved" ? (
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs sm:text-sm text-gray-400 dark:text-gray-500">Ticket resolved. Reopen to reply.</p>
                    <button onClick={() => handleStatusChange(selectedTicket.id, "open")}
                      className="px-3 sm:px-4 py-2 text-xs font-semibold rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors whitespace-nowrap flex-shrink-0">
                      Reopen
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">

                    {/* Attachment previews strip */}
                    {attachments.length > 0 && (
                      <div className="flex flex-wrap gap-2 px-1">
                        {attachments.map((a) => (
                          <div key={a.id} className="relative group/att flex-shrink-0">
                            {a.type === "image" ? (
                              <div className="w-14 h-14 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800">
                                <img src={a.previewUrl} alt={a.file.name} className="w-full h-full object-cover" />
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 max-w-[150px]">
                                <i className="ti ti-file text-gray-400 flex-shrink-0" style={{ fontSize: 14 }} />
                                <span className="text-xs text-gray-600 dark:text-gray-300 truncate">{a.file.name}</span>
                              </div>
                            )}
                            <button
                              onClick={() => handleRemoveAttachment(a.id)}
                              className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-gray-800 dark:bg-gray-500 text-white flex items-center justify-center opacity-0 group-hover/att:opacity-100 transition-opacity shadow-sm"
                            >
                              <i className="ti ti-x" style={{ fontSize: 9 }} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Input row: textarea · paperclip · send */}
                    <div className="flex gap-2 sm:gap-2.5 items-end">
                      {/* Hidden file input */}
                      <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        accept="image/*,.pdf,.doc,.docx,.txt,.xlsx,.csv"
                        className="hidden"
                        onChange={handleAttach}
                      />

                      {/* Textarea */}
                      <textarea ref={inputRef} rows={2} value={reply}
                        onChange={(e) => setReply(e.target.value)} onKeyDown={handleKey}
                        placeholder="Type a reply… (Enter to send)"
                        className="flex-1 text-sm px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-800 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-brand-500/25 focus:border-brand-400 resize-none leading-relaxed transition-all" />

                      {/* Paperclip — beside send */}
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={attachments.length >= 5}
                        className="h-10 sm:h-11 w-10 sm:w-11 flex items-center justify-center rounded-xl sm:rounded-2xl border border-gray-200 dark:border-gray-700 text-gray-400 hover:text-brand-500 hover:border-brand-400 hover:bg-brand-50 dark:hover:bg-brand-900/20 disabled:opacity-30 disabled:cursor-not-allowed transition-all flex-shrink-0"
                        title={attachments.length >= 5 ? "Max 5 files" : "Attach file or image"}
                      >
                        <i className="ti ti-paperclip" style={{ fontSize: 17 }} />
                      </button>

                      {/* Send */}
                      <button onClick={handleSend} disabled={!reply.trim() && attachments.length === 0}
                        className="h-10 sm:h-11 w-10 sm:w-11 flex items-center justify-center rounded-xl sm:rounded-2xl bg-brand-500 hover:bg-brand-600 disabled:opacity-30 disabled:cursor-not-allowed text-white transition-colors flex-shrink-0">
                        <i className="ti ti-send" style={{ fontSize: 17 }} />
                      </button>
                    </div>

                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center gap-5 text-center px-8 bg-gray-50/40 dark:bg-gray-900/40">
              <svg width="130" height="100" viewBox="0 0 120 90" fill="none" xmlns="http://www.w3.org/2000/svg">
                <ellipse cx="60" cy="82" rx="28" ry="5" fill="#e5e7eb" />
                <circle cx="60" cy="46" r="28" fill="#d1fae5" />
                <circle cx="60" cy="46" r="22" fill="#6ee7b7" />
                <path d="M48 46l8 8 16-16" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M92 18l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#34d399" />
                <path d="M100 34l1 2 2 1-2 1-1 2-1-2-2-1 2-1z" fill="#6ee7b7" />
                <path d="M18 30l1.5 3 3 1.5-3 1.5-1.5 3-1.5-3-3-1.5 3-1.5z" fill="#34d399" opacity="0.7" />
                <circle cx="27" cy="55" r="4" fill="#a7f3d0" />
                <circle cx="93" cy="56" r="3" fill="#6ee7b7" />
              </svg>
              <div>
                <p className="text-base font-semibold text-gray-600 dark:text-gray-300">You&apos;re all caught up!</p>
                <p className="text-sm text-gray-400 dark:text-gray-500 mt-1 max-w-[240px]">
                  Select a conversation from the left to start replying.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes tabFadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}