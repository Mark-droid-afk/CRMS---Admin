"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import type { SupportTicket, TicketStatus, TicketType, TicketChannel } from "@/components/types";
import { MOCK_TICKETS, AVATAR_STYLES } from "@/components/data";
import { SupportSkeleton } from "@/components/shared/LoadingScreen";
import Avatar from "@/components/support/Avatar";
import TicketItem from "@/components/support/TicketItem";
import MessageBubble from "@/components/support/MessageBubble";
import NewTicketModal from "@/components/support/NewTicketModal";
import SearchOverlay from "@/components/support/SearchOverlay";
import ReplyBox from "@/components/support/ReplyBox";
import { STATUS_CFG, TYPE_CFG } from "@/components/support/constants";
import { formatDate, genId, getInitials } from "@/components/support/helpers";
import type {
  MsgAttachment,
  TicketMessageExt,
  PendingAttachment,
  ChannelFilter,
  GroupFilter,
} from "@/components/support/types";

// ─── Stat card config ─────────────────────────────────────────────────────────

function buildStatCards(counts: { total: number; unread: number; open: number; resolved: number }) {
  return [
    { label: "Total",    value: counts.total,    icon: "ti-ticket",       bg: "#EEEDFE", color: "#3C3489", iconBg: "#dddcfd" },
    { label: "Unread",   value: counts.unread,   icon: "ti-mail-opened",  bg: "#FEF3C7", color: "#92400E", iconBg: "#fde68a" },
    { label: "Open",     value: counts.open,     icon: "ti-circle-dot",   bg: "#FAEEDA", color: "#854F0B", iconBg: "#fcd9a0" },
    { label: "Resolved", value: counts.resolved, icon: "ti-circle-check", bg: "#EAF3DE", color: "#3B6D11", iconBg: "#c6e9a0" },
  ];
}

// ══════════════════════════════════════════════════════════════════════════════

interface ViewSupportProps {
  initialCustomerId?:     number;
  initialConversationId?: string;
}

export default function ViewSupport({ initialCustomerId, initialConversationId }: ViewSupportProps) {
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

  const selectedTicket = useMemo(
    () => tickets.find((t) => t.id === selectedId) ?? null,
    [tickets, selectedId]
  );

  // ── Side effects ─────────────────────────────────────────────────────────

  useEffect(() => {
    const t = setTimeout(() => setIsLoading(false), 800);
    return () => clearTimeout(t);
  }, []);

  // Auto-select by conversation id (from Tickets module Message button)
  useEffect(() => {
    if (!initialConversationId) return;
    const match = MOCK_TICKETS.find((t) => t.id === initialConversationId);
    if (match) { setSelectedId(match.id); setMobileShowThread(true); }
  }, [initialConversationId]);

  // Auto-select by customer id (from Customer Profiles)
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

  useEffect(() => {
    attachments.forEach((a) => { if (a.previewUrl) URL.revokeObjectURL(a.previewUrl); });
    setAttachments([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  // ── Derived state ─────────────────────────────────────────────────────────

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

  // ── Handlers ──────────────────────────────────────────────────────────────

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

    const msgAttachments: MsgAttachment[] = await Promise.all(
      attachments.map((a) =>
        new Promise<MsgAttachment>((resolve) => {
          if (a.type === "image") {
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

  function handleCloseSearch() {
    if (searchQuery.trim() && !recentSearches.includes(searchQuery.trim())) {
      setRecentSearches((prev) => [searchQuery.trim(), ...prev].slice(0, 5));
    }
    setShowSearch(false);
  }

  function handleSelectTicket(id: string) { setSelectedId(id); setMobileShowThread(true); }
  function handleMobileBack()             { setMobileShowThread(false); setSelectedId(null); }

  function handleCreateTicket(data: {
    customerName: string;
    subject: string;
    type: TicketType;
    message: string;
    channel: TicketChannel;
  }) {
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

  // ── Early returns ─────────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <div className="p-4 sm:p-6 w-full">
        <SupportSkeleton />
      </div>
    );
  }

  const statCards = buildStatCards(counts);

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col w-full" style={{ animation: "tabFadeIn 0.25s ease both" }}>

      {showNewTicket && (
        <NewTicketModal
          onClose={() => setShowNewTicket(false)}
          onSubmit={handleCreateTicket}
        />
      )}

      {/* ── Page header ── */}
      <div className="mb-4 sm:mb-5 flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white/90">Support &amp; Services</h1>
          <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm text-gray-500 dark:text-gray-400">
            Manage customer conversations and tickets.
          </p>
        </div>
        <button
          onClick={() => setShowNewTicket(true)}
          className="flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 active:scale-95 text-white text-sm font-semibold transition-all flex-shrink-0 shadow-sm"
        >
          <i className="ti ti-plus" style={{ fontSize: 15 }} />
          <span className="hidden sm:inline">New Ticket</span>
          <span className="sm:hidden">New</span>
        </button>
      </div>

      {/* ── Stat cards ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-5">
        {statCards.map((s) => (
          <div
            key={s.label}
            className="rounded-xl sm:rounded-2xl px-4 sm:px-5 py-3 sm:py-4 flex items-center gap-3 sm:gap-4 border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm hover:shadow-md transition-shadow"
          >
            <div
              className="w-9 sm:w-11 h-9 sm:h-11 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: s.iconBg }}
            >
              <i className={`ti ${s.icon}`} style={{ fontSize: 18, color: s.color }} />
            </div>
            <div className="min-w-0">
              <p className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white leading-tight">{s.value}</p>
              <p className="text-[11px] sm:text-xs text-gray-400 dark:text-gray-500 truncate mt-0.5">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Messenger panel ── */}
      <div
        className="flex border border-gray-200 dark:border-gray-700 rounded-xl sm:rounded-2xl overflow-hidden bg-white dark:bg-gray-900 shadow-sm relative"
        style={{ height: "calc(100dvh - 280px)", minHeight: 460 }}
      >

        {/* ════ LEFT PANEL ════ */}
        <div className={`flex-shrink-0 flex flex-col border-r border-gray-200 dark:border-gray-700 relative w-full md:w-[300px] lg:w-[360px] ${mobileShowThread ? "hidden md:flex" : "flex"}`}>

          {showSearch && (
            <SearchOverlay
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              channelFilter={channelFilter}
              setChannelFilter={setChannelFilter}
              onClose={handleCloseSearch}
              recentSearches={recentSearches}
              allTickets={tickets}
              onSelectTicket={(id) => { handleSelectTicket(id); setShowSearch(false); }}
            />
          )}

          {/* Inbox header */}
          <div className="px-4 sm:px-5 py-3 sm:py-3.5 border-b border-gray-100 dark:border-gray-800 flex items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-2 flex-shrink-0">
              <div className="relative flex-shrink-0">
                <img
                  src="https://i.pravatar.cc/150?img=12"
                  alt="Staff"
                  style={{ width: 32, height: 32, borderRadius: "50%", border: "2px solid #e5e7eb", objectFit: "cover", display: "block" }}
                />
                {isOnline && (
                  <span
                    className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-green-500 border-2 border-white dark:border-gray-900"
                    style={{ transform: "translate(25%, 25%)" }}
                  />
                )}
              </div>
              <span className="text-sm font-bold text-gray-800 dark:text-gray-100 whitespace-nowrap">Inbox</span>
            </div>

            <div className="relative flex-shrink-0">
              <select
                value={groupFilter}
                onChange={(e) => setGroupFilter(e.target.value as GroupFilter)}
                className={`text-xs font-semibold pl-2.5 sm:pl-3 pr-5 sm:pr-6 py-1.5 rounded-lg border cursor-pointer outline-none appearance-none transition-colors ${
                  groupFilter !== "all"
                    ? "border-brand-400 bg-brand-50 dark:bg-brand-900/20 text-brand-600"
                    : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300"
                }`}
              >
                <option value="all">All</option>
                <option value="open">Open</option>
                <option value="resolved">Resolved</option>
                <option value="unread">Unread</option>
                <option value="read">Read</option>
              </select>
              <i className="ti ti-chevron-down absolute right-1.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 10 }} />
            </div>

            <div className="flex-1" />

            <button
              onClick={() => setShowSearch(true)}
              className="w-8 h-8 flex items-center justify-center rounded-xl text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex-shrink-0"
            >
              <i className="ti ti-search" style={{ fontSize: 17 }} />
            </button>
          </div>

          {/* Ticket list */}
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
                <TicketItem
                  key={t.id}
                  ticket={t}
                  selected={t.id === selectedId}
                  onClick={() => handleSelectTicket(t.id)}
                />
              ))
            )}
          </div>
        </div>

        {/* ════ RIGHT PANEL ════ */}
        <div className={`flex-1 flex flex-col min-w-0 ${mobileShowThread ? "flex" : "hidden md:flex"}`}>
          {selectedTicket ? (
            <>
              {/* Thread header */}
              <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between gap-3 flex-shrink-0">
                <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
                  <button
                    onClick={handleMobileBack}
                    className="md:hidden w-8 h-8 flex items-center justify-center rounded-xl text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex-shrink-0 -ml-1"
                    aria-label="Back to conversations"
                  >
                    <i className="ti ti-chevron-left" style={{ fontSize: 18 }} />
                  </button>
                  <Avatar initials={selectedTicket.initials} index={selectedTicket.avatarIndex} size={40} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm sm:text-base font-bold text-gray-900 dark:text-white truncate">
                        {selectedTicket.customerName}
                      </span>
                      <span
                        className="text-[11px] font-bold px-2 py-0.5 rounded-full hidden sm:inline-block"
                        style={{ background: TYPE_CFG[selectedTicket.type].bg, color: TYPE_CFG[selectedTicket.type].color }}
                      >
                        {TYPE_CFG[selectedTicket.type].label}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 truncate">{selectedTicket.subject}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-xs text-gray-400 font-mono hidden lg:block">#{selectedTicket.id}</span>
                  <select
                    value={selectedTicket.status}
                    onChange={(e) => handleStatusChange(selectedTicket.id, e.target.value as TicketStatus)}
                    className="text-[11px] font-semibold px-2 sm:px-3 py-1.5 rounded-full border-none cursor-pointer outline-none"
                    style={{ background: STATUS_CFG[selectedTicket.status].bg, color: STATUS_CFG[selectedTicket.status].color, appearance: "auto" }}
                  >
                    <option value="unread">Unread</option>
                    <option value="read">Read</option>
                    <option value="open">Open</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-4 sm:py-6 flex flex-col gap-4 bg-gray-50/60 dark:bg-gray-950/30">
                <div className="flex items-center gap-3 my-1">
                  <div className="flex-1 h-px bg-gray-100 dark:bg-gray-800" />
                  <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">
                    {formatDate(selectedTicket.createdAt)}
                  </span>
                  <div className="flex-1 h-px bg-gray-100 dark:bg-gray-800" />
                </div>
                {(selectedTicket.messages as TicketMessageExt[]).map((msg) => (
                  <MessageBubble key={msg.id} msg={msg} />
                ))}
                <div ref={messagesEndRef} />
              </div>

              {/* Reply box */}
              <ReplyBox
                status={selectedTicket.status}
                reply={reply}
                setReply={setReply}
                attachments={attachments}
                onSend={handleSend}
                onAttach={handleAttach}
                onRemoveAttachment={handleRemoveAttachment}
                onReopen={() => handleStatusChange(selectedTicket.id, "open")}
                inputRef={inputRef}
              />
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