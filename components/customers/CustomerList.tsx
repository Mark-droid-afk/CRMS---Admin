"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import type { Customer, CustomerType, ConcernStatus } from "@/components/types";
import { ALL_CUSTOMERS, AVATAR_STYLES } from "@/components/data";
import { CustomerDetail } from "@/components/customers/CustomerDetail";
import { CustomerTableSkeleton, CustomerDetailSkeleton } from "@/components/shared/LoadingScreen";
import { Toast } from "@/components/shared/Toast";
import { CreateContactModal } from "@/components/customers/CustomerModals";

// ── Types ─────────────────────────────────────────────────────────────────────

interface ViewCustomersProps {
  onNavigateToSupport?: (customerId: number) => void;
}

type MainTab = "all" | "group" | "individual" | "leads";
type ToastType = "success" | "error";

// ── Constants ─────────────────────────────────────────────────────────────────

const TYPE_LABEL: Record<CustomerType, string> = {
  vip:           "VIP",
  active:        "Active",
  inactive:      "Inactive",
  lead:          "Lead",
  institutional: "Institutional",
};

const TYPE_STYLE: Record<CustomerType, { bg: string; color: string }> = {
  vip:           { bg: "#FAEEDA", color: "#633806" },
  active:        { bg: "#EEEDFE", color: "#3C3489" },
  inactive:      { bg: "#E1F5EE", color: "#085041" },
  lead:          { bg: "#F1EFE8", color: "#444441" },
  institutional: { bg: "#FCEBEB", color: "#791F1F" },
};

const ITEMS_PER_PAGE    = 10;
const PAGE_SIZE_OPTIONS = [10, 20, 50];
const CUSTOMER_TYPES: CustomerType[] = ["vip", "active", "inactive", "lead", "institutional"];

const MAIN_TABS: { key: MainTab; label: string; group: "contacts" | "leads" }[] = [
  { key: "all",   label: "All contacts", group: "contacts" },
  { key: "leads", label: "All leads",    group: "leads"    },
];

// ── Bulk Delete Modal ─────────────────────────────────────────────────────────

function BulkDeleteModal({ count, onConfirm, onCancel }: { count: number; onConfirm: () => void; onCancel: () => void }) {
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
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          Delete {count} customer{count !== 1 ? "s" : ""}?
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-7">
          {count === 1
            ? "This customer will be permanently removed and cannot be recovered."
            : `These ${count} customers will be permanently removed and cannot be recovered.`}
        </p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-3 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
          <button onClick={onConfirm} className="flex-1 py-3 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-medium transition-colors">Delete</button>
        </div>
      </div>
      <style>{`@keyframes scaleIn { from { opacity:0; transform:scale(0.95); } to { opacity:1; transform:scale(1); } }`}</style>
    </div>,
    document.body
  );
}

// ── Paginator ─────────────────────────────────────────────────────────────────

function Paginator({ currentPage, totalPages, totalItems, itemsPerPage, onPageChange, onPageSizeChange }: {
  currentPage: number; totalPages: number; totalItems: number; itemsPerPage: number;
  onPageChange: (page: number) => void; onPageSizeChange: (size: number) => void;
}) {
  const [inputVal, setInputVal] = useState(String(currentPage));
  useEffect(() => { setInputVal(String(currentPage)); }, [currentPage]);

  const start = Math.min((currentPage - 1) * itemsPerPage + 1, totalItems);
  const end   = Math.min(currentPage * itemsPerPage, totalItems);

  function handleInputChange(raw: string) {
    const digits = raw.replace(/\D/g, "");
    if (digits === "") { setInputVal(""); return; }
    const n = Math.min(Math.max(1, parseInt(digits, 10)), totalPages);
    setInputVal(String(n));
  }

  function commitInput() {
    const n = parseInt(inputVal, 10);
    if (!isNaN(n) && n >= 1 && n <= totalPages) onPageChange(n);
    else setInputVal(String(currentPage));
  }

  const navBtn = "w-7 h-7 flex items-center justify-center rounded-lg border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 hover:border-gray-400 dark:hover:border-gray-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors";

  return (
    <div className="flex items-center gap-2 flex-wrap text-xs text-gray-500 dark:text-gray-400">
      <select value={itemsPerPage} onChange={(e) => onPageSizeChange(Number(e.target.value))}
        className="text-xs px-1.5 py-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 focus:outline-none cursor-pointer">
        {PAGE_SIZE_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
      <span className="whitespace-nowrap">rows per page</span>
      <span className="text-gray-300 dark:text-gray-600 mx-0.5">·</span>
      <span className="whitespace-nowrap">{start}–{end} of {totalItems}</span>
      <span className="text-gray-300 dark:text-gray-600 mx-0.5">·</span>
      <input type="text" inputMode="numeric" value={inputVal}
        onChange={(e) => handleInputChange(e.target.value)}
        onBlur={commitInput}
        onKeyDown={(e) => { if (e.key === "Enter") { commitInput(); (e.target as HTMLInputElement).blur(); } }}
        className="w-10 h-7 text-center text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-500" />
      <span className="whitespace-nowrap">of {totalPages} {totalPages === 1 ? "page" : "pages"}</span>
      <button onClick={() => onPageChange(currentPage - 1)} disabled={currentPage === 1} className={navBtn}>
        <i className="ti ti-chevron-left" style={{ fontSize: 13 }} />
      </button>
      <button onClick={() => onPageChange(currentPage + 1)} disabled={currentPage === totalPages} className={navBtn}>
        <i className="ti ti-chevron-right" style={{ fontSize: 13 }} />
      </button>
    </div>
  );
}

// ── Customer Table ────────────────────────────────────────────────────────────

function CustomerTable({ customers, onSelect, onDelete, isLeads }: {
  customers: Customer[];
  onSelect:  (id: number) => void;
  onDelete:  (ids: number[]) => void;
  isLeads:   boolean;
}) {
  const [search,       setSearch]       = useState("");
  const [typeFilter,   setTypeFilter]   = useState<CustomerType | "all">("all");
  const [currentPage,  setCurrentPage]  = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(ITEMS_PER_PAGE);
  const [checked,      setChecked]      = useState<Set<number>>(new Set());
  const [showConfirm,  setShowConfirm]  = useState(false);

  const filtered = customers.filter((c) => {
    const q           = search.toLowerCase();
    const matchSearch = `${c.firstname} ${c.lastname}`.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.phone.includes(q);
    const matchType   = typeFilter === "all" || c.type === typeFilter;
    return matchSearch && matchType;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage));
  const activePage = Math.min(currentPage, totalPages);
  const start      = (activePage - 1) * itemsPerPage;
  const paginated  = filtered.slice(start, start + itemsPerPage);

  useEffect(() => { setCurrentPage(1); }, [search, typeFilter, itemsPerPage]);
  useEffect(() => { setChecked(new Set()); }, [customers]);

  const pageIds     = paginated.map((c) => c.id);
  const allChecked  = pageIds.length > 0 && pageIds.every((id) => checked.has(id));
  const someChecked = pageIds.some((id) => checked.has(id));
  const selCount    = checked.size;

  function toggleCheck(id: number, e: React.MouseEvent) {
    e.stopPropagation();
    setChecked((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }

  function toggleAll() {
    if (allChecked) setChecked((prev) => { const n = new Set(prev); pageIds.forEach((id) => n.delete(id)); return n; });
    else            setChecked((prev) => { const n = new Set(prev); pageIds.forEach((id) => n.add(id));    return n; });
  }

  function handleDeleteConfirmed() {
    onDelete(Array.from(checked));
    setChecked(new Set());
    setShowConfirm(false);
  }

  const presentTypes = Array.from(new Set(customers.map((c) => c.type)));

  return (
    <>
      <div className="flex flex-col gap-3">
        {/* Toolbar */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-shrink-0">
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as CustomerType | "all")}
                className="appearance-none pl-3 pr-7 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 focus:outline-none focus:ring-1 focus:ring-brand-500 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                <option value="all">All types</option>
                {presentTypes.map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
              </select>
              <i className="ti ti-chevron-down absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 11 }} />
            </div>
            <button className="flex-shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
              <i className="ti ti-layout-columns" style={{ fontSize: 13 }} />
              <span className="hidden sm:inline">Customize columns</span>
              <span className="sm:hidden">Columns</span>
            </button>
            <div className="relative flex-1 min-w-[160px]">
              <i className="ti ti-search absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 13 }} />
              <input type="text" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-brand-500 w-full" />
              {search && (
                <button onClick={() => setSearch("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors">
                  <i className="ti ti-x" style={{ fontSize: 11 }} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Bulk action bar */}
        {selCount > 0 && (
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl"
            style={{ animation: "fadeIn 0.15s ease both" }}>
            <span className="text-sm font-semibold text-blue-700 dark:text-blue-400">{selCount} selected</span>
            <div className="flex items-center gap-2">
              <button onClick={() => setChecked(new Set())} className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline transition-colors">Clear</button>
              <button onClick={() => setShowConfirm(true)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-500 hover:bg-red-600 text-white transition-colors">
                <i className="ti ti-trash" style={{ fontSize: 13 }} />Delete {selCount}
              </button>
            </div>
          </div>
        )}

        <p className="text-xs text-gray-400 dark:text-gray-500 px-1">
          {filtered.length} {isLeads ? "lead" : "contact"}{filtered.length !== 1 ? "s" : ""}
          {typeFilter !== "all" && <span className="ml-1">· filtered by <strong className="text-gray-600 dark:text-gray-300">{TYPE_LABEL[typeFilter as CustomerType]}</strong></span>}
        </p>

        {/* Table */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[580px]">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800 bg-gray-50/80 dark:bg-gray-800/40">
                  <th className="w-10 px-4 py-2.5 text-left">
                    <button onClick={toggleAll}
                      className={`w-3.5 h-3.5 rounded flex items-center justify-center border transition-colors ${
                        allChecked    ? "bg-blue-600 border-blue-600"
                        : someChecked ? "bg-blue-100 border-blue-400 dark:bg-blue-900/30 dark:border-blue-500"
                        : "border-gray-300 dark:border-gray-600 hover:border-blue-400"
                      }`}
                      aria-label="Select all on page">
                      {allChecked && <i className="ti ti-check text-white" style={{ fontSize: 9 }} />}
                      {!allChecked && someChecked && <i className="ti ti-minus text-blue-500 dark:text-blue-400" style={{ fontSize: 9 }} />}
                    </button>
                  </th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide whitespace-nowrap">Name</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide whitespace-nowrap hidden sm:table-cell">Email</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide whitespace-nowrap hidden sm:table-cell">Phone number</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide whitespace-nowrap hidden md:table-cell">Creation date</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide whitespace-nowrap">Customer type</th>
                  <th className="w-10 px-4 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {paginated.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-12 text-center text-sm text-gray-400 dark:text-gray-500">No contacts found.</td></tr>
                ) : (
                  paginated.map((c, i) => {
                    const typeStyle = TYPE_STYLE[c.type] ?? TYPE_STYLE.lead;
                    const isChecked = checked.has(c.id);
                    return (
                      <tr key={c.id}
                        className={`group transition-colors ${isChecked ? "bg-blue-50/60 dark:bg-blue-900/10" : "hover:bg-gray-50 dark:hover:bg-gray-800/50"} ${i !== paginated.length - 1 ? "border-b border-gray-100 dark:border-gray-800" : ""}`}>
                        <td className="px-4 py-3" onClick={(e) => toggleCheck(c.id, e)}>
                          <button
                            className={`w-3.5 h-3.5 rounded flex items-center justify-center border transition-colors ${
                              isChecked ? "bg-blue-600 border-blue-600" : "border-gray-300 dark:border-gray-600 hover:border-blue-400"
                            }`}
                            aria-label={`Select ${c.firstname} ${c.lastname}`}>
                            {isChecked && <i className="ti ti-check text-white" style={{ fontSize: 9 }} />}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <button onClick={() => onSelect(c.id)}
                            className="text-sm font-semibold text-gray-900 dark:text-white underline underline-offset-2 decoration-gray-300 dark:decoration-gray-600 hover:text-brand-600 dark:hover:text-brand-400 hover:decoration-brand-500 transition-colors text-left">
                            {c.firstname} {c.lastname}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-400 dark:text-gray-500 hidden sm:table-cell">{c.email}</td>
                        <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 hidden sm:table-cell">{c.phone}</td>
                        <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap hidden md:table-cell">{c.created}</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold" style={{ background: typeStyle.bg, color: typeStyle.color }}>
                            {TYPE_LABEL[c.type] ?? c.type}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          {!isChecked && (
                            <button
                              onClick={(e) => { e.stopPropagation(); setChecked(new Set([c.id])); setShowConfirm(true); }}
                              className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-400 dark:text-gray-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors opacity-0 group-hover:opacity-100"
                              title="Delete customer">
                              <i className="ti ti-trash" style={{ fontSize: 14 }} />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          {filtered.length > 0 && (
            <div className="flex items-center justify-end px-4 py-3 border-t border-gray-100 dark:border-gray-800">
              <Paginator
                currentPage={activePage}
                totalPages={totalPages}
                totalItems={filtered.length}
                itemsPerPage={itemsPerPage}
                onPageChange={(p) => setCurrentPage(p)}
                onPageSizeChange={(s) => { setItemsPerPage(s); setCurrentPage(1); }}
              />
            </div>
          )}
        </div>
      </div>

      {showConfirm && (
        <BulkDeleteModal
          count={checked.size}
          onConfirm={handleDeleteConfirmed}
          onCancel={() => { setShowConfirm(false); setChecked(new Set()); }}
        />
      )}

      <style>{`@keyframes fadeIn { from { opacity:0; transform:translateY(-4px); } to { opacity:1; transform:translateY(0); } }`}</style>
    </>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function ViewCustomers({ onNavigateToSupport }: ViewCustomersProps) {
  const [customers,  setCustomers]  = useState<Customer[]>(ALL_CUSTOMERS);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [mainTab,    setMainTab]    = useState<MainTab>("all");
  const [showCreate, setShowCreate] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [toast,      setToast]      = useState<{ type: ToastType; message: string } | null>(null);
  const [isLoading,  setIsLoading]  = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setIsLoading(false), 800);
    return () => clearTimeout(t);
  }, []);

  const selected = customers.find((c) => c.id === selectedId) ?? null;

  const datasetMap: Record<MainTab, Customer[]> = {
    all:        customers.filter((c) => c.type !== "lead"),
    group:      customers.filter((c) => c.type === "institutional"),
    individual: customers.filter((c) => c.type !== "lead" && c.type !== "institutional"),
    leads:      customers.filter((c) => c.type === "lead"),
  };

  const dataset = datasetMap[mainTab];
  const isLeads = mainTab === "leads";

  function handleUpdate(updated: Customer) {
    setCustomers((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  }

  function handleConcernStatusChange(concernId: string, status: ConcernStatus) {
    setCustomers((prev) =>
      prev.map((c) => ({
        ...c,
        concerns: (c.concerns ?? []).map((concern) =>
          concern.id === concernId ? { ...concern, status } : concern
        ),
      }))
    );
  }

  function handleDelete(ids: number[]) {
    try {
      setCustomers((prev) => prev.filter((c) => !ids.includes(c.id)));
      setSelectedId(null);
      setToast({
        type: "success",
        message: ids.length === 1 ? "Customer deleted successfully." : `${ids.length} customers deleted successfully.`,
      });
    } catch {
      setToast({ type: "error", message: "Failed to delete. Please try again." });
    }
  }

  function handleCreate(data: Partial<Customer>): boolean {
    try {
      const firstname = (data.firstname ?? "").trim();
      const lastname  = (data.lastname  ?? "").trim();
      const email     = (data.email     ?? "").trim();

      if (!firstname || !lastname || !email) return false;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return false;

      const validTypes: CustomerType[] = ["vip", "active", "inactive", "lead", "institutional"];
      const type: CustomerType = validTypes.includes(data.type as CustomerType)
        ? (data.type as CustomerType)
        : "active";

      setCustomers((prev) => [{
        id:           Date.now(),
        initials:     `${firstname[0]}${lastname[0]}`.toUpperCase(),
        avatarIndex:  Math.floor(Math.random() * AVATAR_STYLES.length),
        firstname, lastname, email,
        phone:        (data.phone    ?? "").trim(),
        location:     (data.location ?? "").trim(),
        type,
        created:      new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
        openTickets:  0, totalOrders: 0, totalSpend: "₱0",
        orders: [], feedback: [], interactions: [], concerns: [],
        status: "active",
      }, ...prev]);
      return true;
    } catch {
      return false;
    }
  }

  // ── Detail view ──────────────────────────────────────────────────────────────
  if (selected) {
    return (
      <>
        <div className="-m-4 sm:-m-6">
          {isLoading ? (
            <CustomerDetailSkeleton />
          ) : (
            <CustomerDetail
              customer={selected}
              onBack={() => setSelectedId(null)}
              onUpdate={handleUpdate}
              onConcernStatusChange={handleConcernStatusChange}
              onDelete={(id) => handleDelete([id])}
              onNavigateToSupport={onNavigateToSupport}
            />
          )}
          <style>{`.scrollbar-hide { scrollbar-width: none; } .scrollbar-hide::-webkit-scrollbar { display: none; }`}</style>
        </div>
        {toast && <Toast type={toast.type} message={toast.message} onDismiss={() => setToast(null)} />}
      </>
    );
  }

  // ── List view ────────────────────────────────────────────────────────────────
  return (
    <>
      <div className="p-4 sm:p-6 mx-auto w-full flex flex-col gap-5">
        <div className="flex items-start sm:items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white/90">Customer Profiles</h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Manage customer accounts and contact information.</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 text-sm font-medium rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
              <i className="ti ti-user-plus" style={{ fontSize: 15 }} />
              <span className="hidden xs:inline">Create a contact</span>
              <span className="xs:hidden">Create</span>
            </button>
            <button onClick={() => setShowImport(true)}
              className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 text-sm font-medium rounded-xl bg-brand-600 hover:bg-brand-700 text-white transition-colors">
              <i className="ti ti-upload" style={{ fontSize: 15 }} />
              <span className="hidden xs:inline">Import contacts</span>
              <span className="xs:hidden">Import</span>
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 dark:border-gray-800">
          <div className="flex gap-0 overflow-x-auto scrollbar-hide -mb-px">
            {MAIN_TABS.map((tab, idx) => {
              const isActive    = mainTab === tab.key;
              const prevTab     = MAIN_TABS[idx - 1];
              const showDivider = prevTab && prevTab.group !== tab.group;
              return (
                <div key={tab.key} className="flex items-center flex-shrink-0">
                  {showDivider && (
                    <div className="self-stretch flex items-center mx-1">
                      <div className="h-5 w-px bg-gray-200 dark:bg-gray-700" />
                    </div>
                  )}
                  <button
                    onClick={() => { setMainTab(tab.key); setSelectedId(null); }}
                    style={{ marginBottom: "-1px" }}
                    className={`inline-flex items-center gap-2 px-3 sm:px-4 py-3 text-sm font-medium border-b-2 transition-all whitespace-nowrap ${
                      isActive ? "border-brand-500 text-brand-600 dark:text-brand-400" : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
                    }`}>
                    {tab.label}
                    <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-xs font-bold bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400">
                      {datasetMap[tab.key].length}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {showCreate && <CreateContactModal onClose={() => setShowCreate(false)} onCreate={handleCreate} />}
      {toast && <Toast type={toast.type} message={toast.message} onDismiss={() => setToast(null)} />}
      <style>{`.scrollbar-hide { scrollbar-width: none; } .scrollbar-hide::-webkit-scrollbar { display: none; }`}</style>
    </>
  );
}