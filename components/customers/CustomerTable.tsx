"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import type { Customer, CustomerType } from "@/components/types";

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
const ITEMS_PER_PAGE    = 10;
const PAGE_SIZE_OPTIONS = [10, 20, 50];

// ── Bulk Delete Modal ─────────────────────────────────────────────────────────

function BulkDeleteModal({ count, onConfirm, onCancel }: { count: number; onConfirm: () => void; onCancel: () => void }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onCancel]);
  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 px-4" onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-sm p-7 shadow-2xl" style={{ animation: "scaleIn 0.18s ease both" }}>
        <div className="w-12 h-12 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center mb-5">
          <i className="ti ti-trash text-red-500" style={{ fontSize: 22 }} />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Delete {count} customer{count !== 1 ? "s" : ""}?</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-7">
          {count === 1 ? "This customer will be permanently removed and cannot be recovered." : `These ${count} customers will be permanently removed and cannot be recovered.`}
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
    setInputVal(String(Math.min(Math.max(1, parseInt(digits, 10)), totalPages)));
  }

  function commitInput() {
    const n = parseInt(inputVal, 10);
    if (!isNaN(n) && n >= 1 && n <= totalPages) onPageChange(n);
    else setInputVal(String(currentPage));
  }

  const navBtn = "w-7 h-7 flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors";

  return (
    <div className="flex items-center gap-2 flex-wrap text-xs text-gray-500 dark:text-gray-400">
      <select value={itemsPerPage} onChange={(e) => onPageSizeChange(Number(e.target.value))}
        className="text-xs px-1.5 py-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 focus:outline-none cursor-pointer">
        {PAGE_SIZE_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
      <span className="whitespace-nowrap">rows</span>
      <span className="text-gray-300 dark:text-gray-600 mx-0.5">·</span>
      <span className="whitespace-nowrap">{start}–{end} of {totalItems}</span>
      <span className="text-gray-300 dark:text-gray-600 mx-0.5">·</span>
      <input type="text" inputMode="numeric" value={inputVal}
        onChange={(e) => handleInputChange(e.target.value)} onBlur={commitInput}
        onKeyDown={(e) => { if (e.key === "Enter") { commitInput(); (e.target as HTMLInputElement).blur(); } }}
        className="w-10 h-7 text-center text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-500" />
      <span className="whitespace-nowrap">of {totalPages}</span>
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

export function CustomerTable({ customers, onSelect, onDelete }: {
  customers: Customer[]; onSelect: (id: number) => void; onDelete: (ids: number[]) => void;
}) {
  const [search,       setSearch]       = useState("");
  const [typeFilter,   setTypeFilter]   = useState<CustomerType | "all">("all");
  const [currentPage,  setCurrentPage]  = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(ITEMS_PER_PAGE);
  const [checked,      setChecked]      = useState<Set<number>>(new Set());
  const [showConfirm,  setShowConfirm]  = useState(false);

  const filtered = customers.filter((c) => {
    const q = search.toLowerCase();
    const matchSearch = `${c.firstname} ${c.lastname}`.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.phone.includes(q);
    return matchSearch && (typeFilter === "all" || c.type === typeFilter);
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage));
  const activePage = Math.min(currentPage, totalPages);
  const paginated  = filtered.slice((activePage - 1) * itemsPerPage, activePage * itemsPerPage);

  useEffect(() => { setCurrentPage(1); }, [search, typeFilter, itemsPerPage]);
  useEffect(() => { setChecked(new Set()); }, [customers]);

  const pageIds     = paginated.map((c) => c.id);
  const allChecked  = pageIds.length > 0 && pageIds.every((id) => checked.has(id));
  const someChecked = pageIds.some((id) => checked.has(id));

  function toggleCheck(id: number, e: React.MouseEvent) {
    e.stopPropagation();
    setChecked((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }

  function toggleAll() {
    if (allChecked) setChecked((prev) => { const n = new Set(prev); pageIds.forEach((id) => n.delete(id)); return n; });
    else            setChecked((prev) => { const n = new Set(prev); pageIds.forEach((id) => n.add(id));    return n; });
  }

  function handleDeleteConfirmed() { onDelete(Array.from(checked)); setChecked(new Set()); setShowConfirm(false); }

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
            <button className="flex-shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
              <i className="ti ti-layout-columns" style={{ fontSize: 13 }} />
              <span className="hidden sm:inline">Customize columns</span>
              <span className="sm:hidden">Columns</span>
            </button>
            <div className="relative flex-1 min-w-[160px]">
              <i className="ti ti-search absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: 13 }} />
              <input type="text" placeholder="Search customers…" value={search} onChange={(e) => setSearch(e.target.value)}
                className="pl-8 pr-8 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-brand-500 w-full" />
              {search && (
                <button onClick={() => setSearch("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors">
                  <i className="ti ti-x" style={{ fontSize: 11 }} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Bulk action bar */}
        {checked.size > 0 && (
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl" style={{ animation: "fadeIn 0.15s ease both" }}>
            <span className="text-sm font-semibold text-blue-700 dark:text-blue-400">{checked.size} selected</span>
            <div className="flex items-center gap-2">
              <button onClick={() => setChecked(new Set())} className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline">Clear</button>
              <button onClick={() => setShowConfirm(true)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-500 hover:bg-red-600 text-white transition-colors">
                <i className="ti ti-trash" style={{ fontSize: 13 }} />Delete {checked.size}
              </button>
            </div>
          </div>
        )}

        <p className="text-xs text-gray-400 dark:text-gray-500 px-1">
          {filtered.length} {filtered.length !== 1 ? "customers" : "customer"}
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
                      className={`w-3.5 h-3.5 rounded flex items-center justify-center border transition-colors ${allChecked ? "bg-blue-600 border-blue-600" : someChecked ? "bg-blue-100 border-blue-400 dark:bg-blue-900/30 dark:border-blue-500" : "border-gray-300 dark:border-gray-600 hover:border-blue-400"}`}
                      aria-label="Select all on page">
                      {allChecked                && <i className="ti ti-check text-white"     style={{ fontSize: 9 }} />}
                      {!allChecked && someChecked && <i className="ti ti-minus text-blue-500" style={{ fontSize: 9 }} />}
                    </button>
                  </th>
                  {["Name", "Email", "Phone number", "Creation date", "Customer type"].map((h, i) => (
                    <th key={h} className={`px-4 py-2.5 text-left text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide whitespace-nowrap ${i === 1 || i === 2 ? "hidden sm:table-cell" : ""} ${i === 3 ? "hidden md:table-cell" : ""}`}>{h}</th>
                  ))}
                  <th className="w-10 px-4 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {paginated.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-16 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center mx-auto">
                        <i className="ti ti-users text-gray-400 dark:text-gray-500" style={{ fontSize: 22 }} />
                      </div>
                      <p className="text-sm text-gray-400 dark:text-gray-500">No customers found.</p>
                    </div>
                  </td></tr>
                ) : (
                  paginated.map((c, i) => {
                    const st        = TYPE_STYLE[c.type] ?? TYPE_STYLE.lead;
                    const isChecked = checked.has(c.id);
                    const isLead    = c.type === "lead";
                    return (
                      <tr key={c.id} className={`group transition-colors ${isChecked ? "bg-blue-50/60 dark:bg-blue-900/10" : "hover:bg-gray-50/80 dark:hover:bg-gray-800/50"} ${i !== paginated.length - 1 ? "border-b border-gray-100 dark:border-gray-800" : ""}`}>
                        <td className="px-4 py-3.5" onClick={(e) => toggleCheck(c.id, e)}>
                          <button className={`w-3.5 h-3.5 rounded flex items-center justify-center border transition-colors ${isChecked ? "bg-blue-600 border-blue-600" : "border-gray-300 dark:border-gray-600 hover:border-blue-400"}`}
                            aria-label={`Select ${c.firstname} ${c.lastname}`}>
                            {isChecked && <i className="ti ti-check text-white" style={{ fontSize: 9 }} />}
                          </button>
                        </td>
                        <td className="px-4 py-3.5">
                          {isLead ? (
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0" style={{ background: st.bg, color: st.color }}>{c.initials}</div>
                              <span className="text-sm font-semibold text-gray-600 dark:text-gray-400">{c.firstname} {c.lastname}</span>
                            </div>
                          ) : (
                            <button onClick={() => onSelect(c.id)} className="flex items-center gap-2.5 group/name text-left">
                              <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0" style={{ background: st.bg, color: st.color }}>{c.initials}</div>
                              <span className="text-sm font-semibold text-gray-900 dark:text-white group-hover/name:text-brand-600 dark:group-hover/name:text-brand-400 transition-colors">{c.firstname} {c.lastname}</span>
                            </button>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-sm text-gray-500 dark:text-gray-400 hidden sm:table-cell">{c.email}</td>
                        <td className="px-4 py-3.5 text-sm text-gray-500 dark:text-gray-400 hidden sm:table-cell">{c.phone}</td>
                        <td className="px-4 py-3.5 text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap hidden md:table-cell">{c.created}</td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold" style={{ background: st.bg, color: st.color }}>{TYPE_LABEL[c.type] ?? c.type}</span>
                        </td>
                        <td className="px-3 py-3.5">
                          {!isChecked && (
                            <button onClick={(e) => { e.stopPropagation(); setChecked(new Set([c.id])); setShowConfirm(true); }}
                              className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors opacity-0 group-hover:opacity-100" title="Delete customer">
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
              <Paginator currentPage={activePage} totalPages={totalPages} totalItems={filtered.length} itemsPerPage={itemsPerPage}
                onPageChange={(p) => setCurrentPage(p)} onPageSizeChange={(s) => { setItemsPerPage(s); setCurrentPage(1); }} />
            </div>
          )}
        </div>
      </div>

      {showConfirm && (
        <BulkDeleteModal count={checked.size} onConfirm={handleDeleteConfirmed} onCancel={() => { setShowConfirm(false); setChecked(new Set()); }} />
      )}

      <style>{`@keyframes fadeIn { from { opacity:0; transform:translateY(-4px); } to { opacity:1; transform:translateY(0); } }`}</style>
    </>
  );
}