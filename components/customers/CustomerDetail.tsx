"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import type { Customer, CustomerType, CustomerStatus, ConcernStatus, Order, Interaction } from "@/components/types";
import { NotesDrawer, type SavedNote } from "@/components/customers/NotesDrawer";
import { HistoryItem, OrderHistoryItem } from "@/components/customers/ActivityHistory";
import { FeedbackTab } from "@/components/customers/FeedbackTab";
import { Toast } from "@/components/shared/Toast";
import {
  DeleteModal,
  NavigateToSupportModal,
  OrderModal,
  ActivityModal,
  ConfirmRemoveModal,
  EditActivityModal,
  EditOrderModal,
} from "@/components/customers/CustomerModals";

// ── Types ─────────────────────────────────────────────────────────────────────

interface CustomerDetailProps {
  customer:               Customer;
  onBack:                 () => void;
  onUpdate?:              (updated: Customer) => void;
  onConcernStatusChange?: (concernId: string, status: ConcernStatus) => void;
  onDelete?:              (id: number) => void;
  onNavigateToSupport?:   (customerId: number) => void;
  onNavigateToMarketing?: (customerId: number) => void;
}

type DetailTab = "overview" | "marketing" | "orders" | "feedback";
type ToastType = "success" | "error";

// ── Constants ─────────────────────────────────────────────────────────────────

const TYPE_LABEL: Record<CustomerType, string> = {
  vip: "VIP", active: "Active", inactive: "Inactive", lead: "Lead", institutional: "Institutional",
};

const TYPE_STYLE: Record<CustomerType, { bg: string; color: string }> = {
  vip:           { bg: "#FAEEDA", color: "#633806" },
  active:        { bg: "#EEEDFE", color: "#3C3489" },
  inactive:      { bg: "#E1F5EE", color: "#085041" },
  lead:          { bg: "#F1EFE8", color: "#444441" },
  institutional: { bg: "#FCEBEB", color: "#791F1F" },
};

const STATUS_LABEL: Record<CustomerStatus, string> = {
  active:    "Active",
  inactive:  "Inactive",
  suspended: "Suspended",
};

const STATUS_STYLE: Record<CustomerStatus, { bg: string; color: string }> = {
  active:    { bg: "#E1F5EE", color: "#085041" },
  inactive:  { bg: "#F1EFE8", color: "#444441" },
  suspended: { bg: "#FCEBEB", color: "#791F1F" },
};

const CUSTOMER_STATUSES: CustomerStatus[] = ["active", "inactive", "suspended"];
const CUSTOMER_TYPES: CustomerType[]      = ["vip", "active", "inactive", "lead", "institutional"];

const CONTACT_OWNERS = [
  "— Assign owner —", "Ana Reyes", "Carlo Mendoza", "Diana Santos",
  "Eduardo Cruz", "Fiona Lim", "Gilbert Torres",
];

const CHANNEL_ICON: Record<string, string> = {
  email:     "ti-mail",
  sms:       "ti-message",
  facebook:  "ti-brand-facebook",
  instagram: "ti-brand-instagram",
  tiktok:    "ti-brand-tiktok",
  "in-app":  "ti-device-mobile",
  phone:     "ti-phone",
  other:     "ti-dots",
};

const ORDER_STATUS_STYLE: Record<string, { bg: string; color: string }> = {
  delivered:  { bg: "#EAF3DE", color: "#27500A" },
  processing: { bg: "#E6F1FB", color: "#0C447C" },
  refunded:   { bg: "#FAEEDA", color: "#633806" },
  cancelled:  { bg: "#FCEBEB", color: "#791F1F" },
};

const MKT_PAGE_SIZE = 5;
const ORD_PAGE_SIZE = 5;

// ── Small helper: inline paginator ────────────────────────────────────────────

function MiniPaginator({ page, total, pageSize, onChange }: {
  page: number; total: number; pageSize: number; onChange: (p: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (totalPages <= 1) return null;
  const start = (page - 1) * pageSize + 1;
  const end   = Math.min(page * pageSize, total);
  const btn   = "w-7 h-7 flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-xs";
  return (
    <div className="flex items-center justify-between pt-3 border-t border-gray-100 dark:border-gray-800 mt-1">
      <span className="text-xs text-gray-400 dark:text-gray-500">{start}–{end} of {total}</span>
      <div className="flex items-center gap-1">
        <button onClick={() => onChange(page - 1)} disabled={page === 1} className={btn}>
          <i className="ti ti-chevron-left" style={{ fontSize: 13 }} />
        </button>
        <span className="text-xs text-gray-500 dark:text-gray-400 w-12 text-center">
          {page} / {totalPages}
        </span>
        <button onClick={() => onChange(page + 1)} disabled={page === totalPages} className={btn}>
          <i className="ti ti-chevron-right" style={{ fontSize: 13 }} />
        </button>
      </div>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────

export function CustomerDetail({
  customer: c, onBack, onUpdate, onConcernStatusChange, onDelete, onNavigateToMarketing,
}: CustomerDetailProps) {

  const isLead = c.type === "lead";

  // Build visible tabs — leads don't get Orders
  const TABS: { key: DetailTab; label: string }[] = [
    { key: "overview",  label: "Overview"  },
    { key: "marketing", label: "Marketing" },
    ...(!isLead ? [{ key: "orders" as DetailTab, label: "Orders" }] : []),
    { key: "feedback",  label: "Feedback"  },
  ];

  const [activeTab,        setActiveTab]        = useState<DetailTab>("overview");
  const [moreOpen,         setMoreOpen]         = useState(false);
  const [showDelete,       setShowDelete]       = useState(false);
  const [notesOpen,        setNotesOpen]        = useState(false);
  const [toast,            setToast]            = useState<{ type: ToastType; message: string } | null>(null);
  const [selectedOrder,    setSelectedOrder]    = useState<Order | null>(null);
  const [selectedActivity, setSelectedActivity] = useState<Interaction | null>(null);
  const [contactOwner,     setContactOwner]     = useState(CONTACT_OWNERS[0]);
  const [supportNavTarget, setSupportNavTarget] = useState<{ concernSubject: string } | null>(null);

  // Status & type
  const [customerType,   setCustomerType]   = useState<CustomerType>(c.type);
  const [customerStatus, setCustomerStatus] = useState<CustomerStatus>(c.status ?? "active");

  // Marketing filters
  const [mktSearch,      setMktSearch]      = useState("");
  const [mktTypeFilter,  setMktTypeFilter]  = useState("all");
  const [mktSort,        setMktSort]        = useState<"newest" | "oldest">("newest");
  const [mktPage,        setMktPage]        = useState(1);

  // Orders filters
  const [ordSearch,       setOrdSearch]       = useState("");
  const [ordStatusFilter, setOrdStatusFilter] = useState("all");
  const [ordSort,         setOrdSort]         = useState<"newest" | "oldest" | "amount-high" | "amount-low">("newest");
  const [ordPage,         setOrdPage]         = useState(1);

  // Editing / removing
  const [editingActivity,  setEditingActivity]  = useState<Interaction | null>(null);
  const [editingOrder,     setEditingOrder]     = useState<Order | null>(null);
  const [removingLabel,    setRemovingLabel]    = useState<string | null>(null);
  const [removingKind,     setRemovingKind]     = useState<"activity" | "order" | null>(null);
  const [removingIndex,    setRemovingIndex]    = useState<number | null>(null);

  const [localInteractions, setLocalInteractions] = useState(() => [...c.interactions]);
  const [localOrders,       setLocalOrders]       = useState(() => [...c.orders]);

  // Sync when customer changes
  useEffect(() => { setCustomerType(c.type);                     }, [c.id]);
  useEffect(() => { setCustomerStatus(c.status ?? "active");     }, [c.id]);
  useEffect(() => { setLocalInteractions([...c.interactions]);   }, [c.id]);
  useEffect(() => { setLocalOrders([...c.orders]);               }, [c.id]);
  // Reset pages when filters change
  useEffect(() => { setMktPage(1); }, [mktSearch, mktTypeFilter, mktSort]);
  useEffect(() => { setOrdPage(1); }, [ordSearch, ordStatusFilter, ordSort]);
  // If we're on Orders tab and the customer is a lead, fall back to overview
  useEffect(() => {
    if (isLead && activeTab === "orders") setActiveTab("overview");
  }, [isLead]);

  // ── Notes ──
  const notesKey = `customer_notes_${c.id}`;
  const [notes, setNotes] = useState<SavedNote[]>(() => {
    if (typeof window !== "undefined") {
      try { const r = localStorage.getItem(notesKey); return r ? JSON.parse(r) : []; } catch { return []; }
    }
    return [];
  });
  useEffect(() => { try { localStorage.setItem(notesKey, JSON.stringify(notes)); } catch {} }, [notes, notesKey]);
  useEffect(() => { try { const r = localStorage.getItem(notesKey); setNotes(r ? JSON.parse(r) : []); } catch { setNotes([]); } }, [c.id]);

  function handleNoteSave(text: string) {
    const n: SavedNote = { id: `note_${Date.now()}_${Math.random().toString(36).slice(2)}`, text, createdAt: new Date().toISOString(), author: "You" };
    setNotes((prev) => [n, ...prev]);
    setToast({ type: "success", message: "Note saved successfully." });
  }
  function handleNoteDelete(id: string) {
    setNotes((prev) => prev.filter((n) => n.id !== id));
    setToast({ type: "success", message: "Note deleted." });
  }

  const moreRef   = useRef<HTMLDivElement>(null);
  const typeStyle = TYPE_STYLE[customerType] ?? TYPE_STYLE.lead;

  useEffect(() => {
    const h = (e: MouseEvent) => { if (moreRef.current && !moreRef.current.contains(e.target as Node)) setMoreOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  // ── Filtered & paginated interactions ──
  const mktInteractionTypes = useMemo(() => Array.from(new Set(localInteractions.map((i) => i.type))), [localInteractions]);

  const filteredInteractions = useMemo(() => {
    let items = [...localInteractions];
    if (mktSearch.trim()) { const q = mktSearch.toLowerCase(); items = items.filter((i) => i.type.toLowerCase().includes(q) || i.text.toLowerCase().includes(q) || (i.title ?? "").toLowerCase().includes(q)); }
    if (mktTypeFilter !== "all") items = items.filter((i) => i.type === mktTypeFilter);
    if (mktSort === "oldest") items = items.reverse();
    return items;
  }, [localInteractions, mktSearch, mktTypeFilter, mktSort]);

  const pagedInteractions = useMemo(() => {
    const start = (mktPage - 1) * MKT_PAGE_SIZE;
    return filteredInteractions.slice(start, start + MKT_PAGE_SIZE);
  }, [filteredInteractions, mktPage]);

  // ── Filtered & paginated orders ──
  const filteredOrders = useMemo(() => {
    let items = [...localOrders];
    if (ordSearch.trim()) { const q = ordSearch.toLowerCase(); items = items.filter((o) => o.product.toLowerCase().includes(q) || o.id.toLowerCase().includes(q)); }
    if (ordStatusFilter !== "all") items = items.filter((o) => o.status === ordStatusFilter);
    switch (ordSort) {
      case "oldest":      items = items.reverse(); break;
      case "amount-high": items = items.sort((a, b) => parseFloat(b.amount.replace(/[^\d.]/g, "")) - parseFloat(a.amount.replace(/[^\d.]/g, ""))); break;
      case "amount-low":  items = items.sort((a, b) => parseFloat(a.amount.replace(/[^\d.]/g, "")) - parseFloat(b.amount.replace(/[^\d.]/g, ""))); break;
    }
    return items;
  }, [localOrders, ordSearch, ordStatusFilter, ordSort]);

  const pagedOrders = useMemo(() => {
    const start = (ordPage - 1) * ORD_PAGE_SIZE;
    return filteredOrders.slice(start, start + ORD_PAGE_SIZE);
  }, [filteredOrders, ordPage]);

  // ── Handlers ──
  function handleDeleteConfirmed() {
    setShowDelete(false);
    try { onDelete?.(c.id); setToast({ type: "success", message: `${c.firstname} ${c.lastname} was deleted.` }); }
    catch { setToast({ type: "error", message: "Failed to delete customer. Please try again." }); }
  }

  function handleSupportNavConfirmed() { setSupportNavTarget(null); onNavigateToMarketing?.(c.id); }

  function handleTypeChange(t: CustomerType) {
    // Prevent changing a lead's type without explicit intention — allow it but warn in toast
    setCustomerType(t);
    onUpdate?.({ ...c, type: t, status: customerStatus });
    setToast({ type: "success", message: "Customer type updated." });
  }

  function handleStatusChange(s: CustomerStatus) {
    setCustomerStatus(s);
    onUpdate?.({ ...c, type: customerType, status: s });
    setToast({ type: "success", message: `Status set to ${STATUS_LABEL[s]}.` });
  }

  function handleActivityEdit(updated: Interaction) {
    setLocalInteractions((prev) => prev.map((i) => i === editingActivity ? updated : i));
    setToast({ type: "success", message: "Activity updated." });
  }

  function handleActivityRemoveConfirm() {
    if (removingIndex === null) return;
    setLocalInteractions((prev) => prev.filter((_, i) => i !== removingIndex));
    setRemovingLabel(null); setRemovingKind(null); setRemovingIndex(null);
    setToast({ type: "success", message: "Activity removed." });
  }

  function handleOrderEdit(updated: Order) {
    setLocalOrders((prev) => prev.map((o) => o.id === updated.id ? updated : o));
    setToast({ type: "success", message: "Order updated." });
  }

  function handleOrderRemoveConfirm() {
    if (removingIndex === null) return;
    setLocalOrders((prev) => prev.filter((_, i) => i !== removingIndex));
    setRemovingLabel(null); setRemovingKind(null); setRemovingIndex(null);
    setToast({ type: "success", message: "Order removed." });
  }

  const concerns = c.concerns ?? [];
  const statusStyle = STATUS_STYLE[customerStatus] ?? STATUS_STYLE.active;

  // Top-5 recent for overview
  const recentOrders       = useMemo(() => [...localOrders].slice(0, 5),       [localOrders]);
  const recentInteractions = useMemo(() => [...localInteractions].slice(0, 5), [localInteractions]);

  return (
    <>
      <div style={{ animation: "fadeSlideIn 0.2s ease both" }}>

        {/* ── Header ── */}
        <div className="w-full bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 sticky top-0 z-30">
          <div className="flex items-center gap-2 px-4 sm:px-6 h-12 min-w-0">
            <button onClick={onBack}
              className="flex items-center justify-center w-8 h-8 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex-shrink-0"
              aria-label="Go back">
              <i className="ti ti-arrow-left" style={{ fontSize: 16 }} />
            </button>
            <div className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold flex-shrink-0"
              style={{ background: "#E1F5EE", color: "#085041" }}>
              {c.initials}
            </div>
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <span className="text-sm font-semibold text-gray-900 dark:text-white truncate">{c.firstname} {c.lastname}</span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold flex-shrink-0 hidden xs:inline-flex"
                style={{ background: typeStyle.bg, color: typeStyle.color }}>
                {TYPE_LABEL[customerType]}
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold flex-shrink-0 hidden sm:inline-flex"
                style={{ background: statusStyle.bg, color: statusStyle.color }}>
                {STATUS_LABEL[customerStatus]}
              </span>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0 ml-auto">
              <button onClick={() => setNotesOpen(true)}
                className="relative w-8 h-8 flex items-center justify-center rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                title="Notes">
                <i className="ti ti-pencil" style={{ fontSize: 14 }} />
                {notes.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-[15px] h-[15px] bg-amber-400 text-white text-[8px] font-bold rounded-full flex items-center justify-center leading-none">
                    {notes.length > 9 ? "9+" : notes.length}
                  </span>
                )}
              </button>
              <button onClick={() => onNavigateToMarketing?.(c.id)}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                title="Send Campaign Email">
                <i className="ti ti-mail" style={{ fontSize: 14 }} />
              </button>
              <div className="w-px h-4 bg-gray-200 dark:bg-gray-700 mx-0.5 flex-shrink-0" />
              <div className="relative" ref={moreRef}>
                <button onClick={() => setMoreOpen((v) => !v)}
                  className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                  title="More options">
                  <i className="ti ti-dots" style={{ fontSize: 14 }} />
                </button>
                {moreOpen && (
                  <div className="absolute right-0 top-full mt-1 w-52 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl z-50 py-1 overflow-hidden">
                    <button onClick={() => { setMoreOpen(false); setShowDelete(true); }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors text-left">
                      <i className="ti ti-trash" style={{ fontSize: 15 }} />Delete
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex overflow-x-auto scrollbar-hide -mb-px px-4 sm:px-6">
            {TABS.map((tab) => (
              <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                className={`py-2.5 px-4 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === tab.key
                    ? "border-brand-500 text-brand-600 dark:text-brand-400"
                    : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                }`}>
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Tab Content ── */}
        <div className="bg-white dark:bg-gray-900 pb-8 px-4 sm:px-6 pt-4">

          {/* ══ OVERVIEW ══ */}
          {activeTab === "overview" && (
            <div className="flex flex-col lg:flex-row gap-3">

              {/* Left sidebar — info */}
              <div className="w-full lg:w-60 lg:flex-shrink-0 flex flex-col gap-3">
                <div className="bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3.5">
                  <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-gray-200 dark:border-gray-700">
                    <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest">Information</span>
                  </div>
                  <div className="grid grid-cols-2 lg:grid-cols-1 gap-3">
                    {[
                      { label: "Lastname",  value: c.lastname  },
                      { label: "Firstname", value: c.firstname },
                    ].map(({ label, value }) => (
                      <div key={label}>
                        <div className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-0.5">{label}</div>
                        <div className="text-sm font-medium text-gray-800 dark:text-gray-200">{value || <span className="text-gray-300 dark:text-gray-600 italic">—</span>}</div>
                      </div>
                    ))}
                    <div className="col-span-2 lg:col-span-1">
                      <div className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-0.5">Email</div>
                      <div className="text-sm font-medium break-words" style={{ color: "#5c6ef8" }}>{c.email || <span className="italic">—</span>}</div>
                    </div>
                    {[
                      { label: "Phone",    value: c.phone    },
                      { label: "Location", value: c.location },
                      { label: "Joined",   value: c.created  },
                    ].map(({ label, value }) => (
                      <div key={label}>
                        <div className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-0.5">{label}</div>
                        <div className="text-sm font-medium text-gray-800 dark:text-gray-200">{value || <span className="text-gray-300 dark:text-gray-600 italic">—</span>}</div>
                      </div>
                    ))}

                    {/* Status — not shown for leads */}
                    {!isLead && (
                      <div className="col-span-2 lg:col-span-1">
                        <div className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1.5">Status</div>
                        <div className="relative">
                          <select value={customerStatus} onChange={(e) => handleStatusChange(e.target.value as CustomerStatus)}
                            className="w-full appearance-none pl-2.5 pr-7 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/30 cursor-pointer transition">
                            {CUSTOMER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                          </select>
                          <i className="ti ti-chevron-down absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 11 }} />
                        </div>
                      </div>
                    )}

                    {/* Type — locked to "lead" for leads */}
                    <div className="col-span-2 lg:col-span-1">
                      <div className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1.5">Customer type</div>
                      {isLead ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold"
                          style={{ background: TYPE_STYLE.lead.bg, color: TYPE_STYLE.lead.color }}>
                          Lead
                        </span>
                      ) : (
                        <div className="relative">
                          <select value={customerType} onChange={(e) => handleTypeChange(e.target.value as CustomerType)}
                            className="w-full appearance-none pl-2.5 pr-7 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/30 cursor-pointer transition">
                            {CUSTOMER_TYPES.filter((t) => t !== "lead").map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
                          </select>
                          <i className="ti ti-chevron-down absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 11 }} />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Contact owner */}
                  <div className="mt-3">
                    <div className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1.5">Contact owner</div>
                    <div className="relative">
                      <select value={contactOwner} onChange={(e) => setContactOwner(e.target.value)}
                        className="text-sm px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-500/30 w-full appearance-none pr-8">
                        {CONTACT_OWNERS.map((o) => <option key={o} value={o}>{o}</option>)}
                      </select>
                      <i className="ti ti-chevron-down absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 12 }} />
                    </div>
                  </div>
                </div>
              </div>

              {/* Right panel */}
              <div className="flex-1 min-w-0 flex flex-col gap-3">

                {/* Metric cards — hide order/spend metrics for leads */}
                {!isLead && (
                  <div className="grid grid-cols-2 gap-2.5">
                    {[
                      { label: "Total orders", value: String(c.totalOrders),     icon: "ti-shopping-cart" },
                      { label: "Total spend",  value: c.totalSpend,              icon: "ti-currency-peso" },
                      { label: "Open tickets", value: String(c.openTickets),     icon: "ti-ticket"        },
                      { label: "Reviews",      value: String(c.feedback.length), icon: "ti-star"          },
                    ].map((m) => (
                      <div key={m.label} className="bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl p-3.5 flex flex-col gap-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide leading-tight">{m.label}</span>
                          <div className="w-6 h-6 rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 flex items-center justify-center flex-shrink-0">
                            <i className={`ti ${m.icon} text-gray-500 dark:text-gray-400`} style={{ fontSize: 13 }} />
                          </div>
                        </div>
                        <div className="text-2xl font-bold text-gray-900 dark:text-white">{m.value}</div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Recent Marketing Interactions */}
                <div className="bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-100">Recent Marketing</h3>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-gray-600 dark:text-gray-400 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 px-2.5 py-1 rounded-full">
                        {localInteractions.length}
                      </span>
                      {localInteractions.length > 0 && (
                        <button onClick={() => setActiveTab("marketing")}
                          className="text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline">
                          View all
                        </button>
                      )}
                    </div>
                  </div>
                  {recentInteractions.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-3 min-h-[120px]">
                      <i className="ti ti-speakerphone text-gray-300 dark:text-gray-600" style={{ fontSize: 22 }} />
                      <p className="text-sm text-gray-400 dark:text-gray-500">No marketing history yet.</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100 dark:divide-gray-700/60">
                      {recentInteractions.map((item, i) => {
                        const chIcon = CHANNEL_ICON[item.channel ?? "other"] ?? "ti-activity";
                        return (
                          <div key={i} className="px-4 py-3 flex items-start gap-3 hover:bg-gray-100 dark:hover:bg-gray-800/60 transition-colors">
                            <div className="mt-0.5 w-7 h-7 rounded-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 flex items-center justify-center flex-shrink-0">
                              <i className={`ti ${chIcon} text-gray-400 dark:text-gray-500`} style={{ fontSize: 12 }} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <button onClick={() => setSelectedActivity(item)}
                                  className="text-sm font-semibold text-gray-800 dark:text-gray-100 hover:text-brand-600 dark:hover:text-brand-400 transition-colors text-left truncate">
                                  {item.title ?? item.type}
                                </button>
                                <span className="text-xs text-gray-400 dark:text-gray-500 flex-shrink-0">{item.date}</span>
                              </div>
                              <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">{item.text}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Recent Orders — hidden for leads */}
                {!isLead && (
                  <div className="bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
                    <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-100">Recent Orders</h3>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-gray-600 dark:text-gray-400 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 px-2.5 py-1 rounded-full">
                          {localOrders.length}
                        </span>
                        {localOrders.length > 0 && (
                          <button onClick={() => setActiveTab("orders")}
                            className="text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline">
                            View all
                          </button>
                        )}
                      </div>
                    </div>
                    {recentOrders.length === 0 ? (
                      <div className="flex flex-col items-center justify-center gap-3 min-h-[120px]">
                        <i className="ti ti-shopping-bag text-gray-300 dark:text-gray-600" style={{ fontSize: 22 }} />
                        <p className="text-sm text-gray-400 dark:text-gray-500">No orders yet.</p>
                      </div>
                    ) : (
                      <div className="divide-y divide-gray-100 dark:divide-gray-700/60">
                        {recentOrders.map((order) => {
                          const st = ORDER_STATUS_STYLE[order.status] ?? ORDER_STATUS_STYLE.processing;
                          return (
                            <div key={order.id} className="px-4 py-3 flex items-start gap-3 hover:bg-gray-100 dark:hover:bg-gray-800/60 transition-colors">
                              <div className="mt-0.5 w-7 h-7 rounded-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 flex items-center justify-center flex-shrink-0">
                                <i className="ti ti-shopping-bag text-gray-400 dark:text-gray-500" style={{ fontSize: 12 }} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <button onClick={() => setSelectedOrder(order)}
                                    className="text-sm font-semibold text-gray-800 dark:text-gray-100 hover:text-brand-600 dark:hover:text-brand-400 transition-colors text-left truncate">
                                    {order.product}
                                  </button>
                                  <span className="text-xs text-gray-400 dark:text-gray-500 flex-shrink-0">{order.date}</span>
                                </div>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span className="text-xs text-gray-400 dark:text-gray-500">{order.id}</span>
                                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ background: st.bg, color: st.color }}>
                                    {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                                  </span>
                                  <span className="text-xs font-bold text-gray-700 dark:text-gray-300 ml-auto">{order.amount}</span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Recent Concerns */}
                <div className="bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-100">Recent Concerns</h3>
                    <span className="text-xs font-semibold text-gray-600 dark:text-gray-400 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 px-2.5 py-1 rounded-full">{concerns.length}</span>
                  </div>
                  {concerns.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-3 min-h-[100px]">
                      <i className="ti ti-inbox text-gray-300 dark:text-gray-600" style={{ fontSize: 22 }} />
                      <p className="text-sm text-gray-400 dark:text-gray-500">No concerns yet.</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-200 dark:divide-gray-700">
                      {concerns.map((concern) => (
                        <div key={concern.id} className="px-4 py-3 flex items-start justify-between gap-3 hover:bg-gray-100 dark:hover:bg-gray-800/60 transition-colors">
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-semibold text-gray-800 dark:text-gray-100 truncate">{concern.subject}</div>
                            <div className="text-xs text-gray-500 dark:text-gray-500 mt-0.5">{concern.type} · {concern.date}</div>
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <span className={`text-xs font-bold px-2.5 py-1 rounded-full uppercase tracking-wide ${
                              concern.status === "resolved" ? "bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400"
                              : concern.status === "pending" ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400"
                              : "bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400"
                            }`}>{concern.status}</span>
                            <button onClick={() => setSupportNavTarget({ concernSubject: concern.subject })}
                              className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-400 hover:text-brand-600 hover:bg-white dark:hover:bg-gray-900 dark:hover:text-brand-400 transition-colors">
                              <i className="ti ti-arrow-right" style={{ fontSize: 14 }} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ══ MARKETING ══ */}
          {activeTab === "marketing" && (
            <div className="flex flex-col gap-3">
              <div className="bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 flex flex-col gap-2.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="relative">
                    <select value={mktTypeFilter} onChange={(e) => setMktTypeFilter(e.target.value)}
                      className="appearance-none pl-3 pr-7 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 focus:outline-none focus:ring-1 focus:ring-brand-500 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                      <option value="all">All types</option>
                      {mktInteractionTypes.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                    <i className="ti ti-chevron-down absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 11 }} />
                  </div>
                  <div className="relative">
                    <select value={mktSort} onChange={(e) => setMktSort(e.target.value as typeof mktSort)}
                      className="appearance-none pl-3 pr-7 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 focus:outline-none focus:ring-1 focus:ring-brand-500 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                      <option value="newest">Newest first</option>
                      <option value="oldest">Oldest first</option>
                    </select>
                    <i className="ti ti-chevron-down absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 11 }} />
                  </div>
                  <span className="text-xs text-gray-400 dark:text-gray-500 ml-auto">
                    {filteredInteractions.length} {filteredInteractions.length === 1 ? "activity" : "activities"}
                  </span>
                </div>
                <div className="relative">
                  <i className="ti ti-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 13 }} />
                  <input type="text" placeholder="Search by activity name or title…" value={mktSearch} onChange={(e) => setMktSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition" />
                  {mktSearch && <button onClick={() => setMktSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"><i className="ti ti-x" style={{ fontSize: 12 }} /></button>}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-2">
                {filteredInteractions.length === 0 ? (
                  <div className="py-10 text-center">
                    <i className="ti ti-speakerphone text-gray-300 dark:text-gray-600" style={{ fontSize: 28 }} />
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-3">
                      {localInteractions.length === 0 ? "No marketing history yet." : "No results match your filters."}
                    </p>
                  </div>
                ) : (
                  <>
                    {pagedInteractions.map((item, i) => {
                      const realIndex = localInteractions.indexOf(item);
                      return (
                        <HistoryItem key={i} item={item}
                          onClick={() => setSelectedActivity(item)}
                          onEdit={() => setEditingActivity(item)}
                          onRemove={() => { setRemovingLabel(item.title ?? item.type); setRemovingKind("activity"); setRemovingIndex(realIndex); }}
                        />
                      );
                    })}
                    <MiniPaginator page={mktPage} total={filteredInteractions.length} pageSize={MKT_PAGE_SIZE} onChange={setMktPage} />
                  </>
                )}
              </div>
            </div>
          )}

          {/* ══ ORDERS (contacts only) ══ */}
          {activeTab === "orders" && !isLead && (
            <div className="flex flex-col gap-3">
              <div className="bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 flex flex-col gap-2.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="relative">
                    <select value={ordStatusFilter} onChange={(e) => setOrdStatusFilter(e.target.value)}
                      className="appearance-none pl-3 pr-7 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 focus:outline-none focus:ring-1 focus:ring-brand-500 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                      <option value="all">All statuses</option>
                      <option value="delivered">Delivered</option>
                      <option value="processing">Processing</option>
                      <option value="refunded">Refunded</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                    <i className="ti ti-chevron-down absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 11 }} />
                  </div>
                  <div className="relative">
                    <select value={ordSort} onChange={(e) => setOrdSort(e.target.value as typeof ordSort)}
                      className="appearance-none pl-3 pr-7 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 focus:outline-none focus:ring-1 focus:ring-brand-500 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                      <option value="newest">Newest first</option>
                      <option value="oldest">Oldest first</option>
                      <option value="amount-high">Amount: high to low</option>
                      <option value="amount-low">Amount: low to high</option>
                    </select>
                    <i className="ti ti-chevron-down absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 11 }} />
                  </div>
                  <span className="text-xs text-gray-400 dark:text-gray-500 ml-auto">
                    {filteredOrders.length} {filteredOrders.length === 1 ? "order" : "orders"}
                  </span>
                </div>
                <div className="relative">
                  <i className="ti ti-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 13 }} />
                  <input type="text" placeholder="Search orders…" value={ordSearch} onChange={(e) => setOrdSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition" />
                  {ordSearch && <button onClick={() => setOrdSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"><i className="ti ti-x" style={{ fontSize: 12 }} /></button>}
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl py-12 flex flex-col items-center gap-3">
                  <i className="ti ti-shopping-bag text-gray-300 dark:text-gray-600" style={{ fontSize: 28 }} />
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {localOrders.length === 0 ? "No orders yet." : "No orders match your filters."}
                  </p>
                </div>
              ) : (
                <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-2">
                  {pagedOrders.map((order) => {
                    const realIndex = localOrders.findIndex((o) => o.id === order.id);
                    return (
                      <OrderHistoryItem key={order.id} order={order}
                        onClick={() => setSelectedOrder(order)}
                        onEdit={() => setEditingOrder(order)}
                        onRemove={() => { setRemovingLabel(order.product); setRemovingKind("order"); setRemovingIndex(realIndex); }}
                      />
                    );
                  })}
                  <MiniPaginator page={ordPage} total={filteredOrders.length} pageSize={ORD_PAGE_SIZE} onChange={setOrdPage} />
                </div>
              )}
            </div>
          )}

          {/* ══ FEEDBACK ══ */}
          {activeTab === "feedback" && <FeedbackTab feedback={c.feedback ?? []} />}
        </div>
      </div>

      {/* ── Notes Drawer ── */}
      <NotesDrawer open={notesOpen} customerName={`${c.firstname} ${c.lastname}`} notes={notes}
        onClose={() => setNotesOpen(false)} onSave={handleNoteSave} onDelete={handleNoteDelete} />

      {/* ── Modals ── */}
      {showDelete        && <DeleteModal name={`${c.firstname} ${c.lastname}`} onConfirm={handleDeleteConfirmed} onCancel={() => setShowDelete(false)} />}
      {supportNavTarget  && <NavigateToSupportModal customerName={`${c.firstname} ${c.lastname}`} concernSubject={supportNavTarget.concernSubject} onConfirm={handleSupportNavConfirmed} onCancel={() => setSupportNavTarget(null)} />}
      {selectedOrder     && <OrderModal    order={selectedOrder}   onClose={() => setSelectedOrder(null)}    />}
      {selectedActivity  && <ActivityModal item={selectedActivity} onClose={() => setSelectedActivity(null)} />}
      {editingActivity   && <EditActivityModal item={editingActivity} onSave={handleActivityEdit} onClose={() => setEditingActivity(null)} />}
      {editingOrder      && <EditOrderModal    order={editingOrder}  onSave={handleOrderEdit}     onClose={() => setEditingOrder(null)}    />}
      {removingLabel !== null && (
        <ConfirmRemoveModal label={removingLabel}
          onConfirm={removingKind === "activity" ? handleActivityRemoveConfirm : handleOrderRemoveConfirm}
          onCancel={() => { setRemovingLabel(null); setRemovingKind(null); setRemovingIndex(null); }} />
      )}

      {toast && <Toast type={toast.type} message={toast.message} onDismiss={() => setToast(null)} />}

      <style>{`
        @keyframes fadeSlideIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        .scrollbar-hide { scrollbar-width: none; }
        .scrollbar-hide::-webkit-scrollbar { display: none; }
      `}</style>
    </>
  );
}