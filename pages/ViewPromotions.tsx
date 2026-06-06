"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import type {
  StorePromotion as Promotion,
  CreateStorePromotionPayload,
} from "@/components/types";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PromotionDetail } from "@/components/promotions/PromotionDetails";
import { PROMOTIONS_DATA, PROMOTION_TYPE_CONFIG } from "@/components/data";
import { PromotionsSkeleton } from "@/components/shared/LoadingScreen";
import {
  StorePromotionDetailModal,
  DeleteStorePromotionModal,
  CreateStorePromotionModal,
  EditStorePromotionModal,
} from "@/components/promotions/PromotionModals";


// ── Types ─────────────────────────────────────────────────────────────────────

type Tab = "all" | "draft" | "accomplished" | "cancelled";

// ── Toast ─────────────────────────────────────────────────────────────────────

function Toast({
  title,
  message,
  onClose,
}: {
  title: string;
  message: string;
  onClose: () => void;
}) {
  useEffect(() => {
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, [onClose]);

  return createPortal(
    <div
      role="alert"
      className="fixed bottom-6 right-6 z-[9999] flex items-start gap-3 px-4 py-3.5 rounded-2xl border border-green-200 dark:border-green-500/20 bg-white dark:bg-gray-900 shadow-2xl max-w-sm"
      style={{ animation: "toastIn 0.3s cubic-bezier(0.34,1.56,0.64,1) both" }}
    >
      <div className="w-8 h-8 rounded-full bg-green-50 dark:bg-green-500/10 flex items-center justify-center flex-shrink-0 mt-0.5">
        <i className="ti ti-circle-check" style={{ fontSize: 16, color: "#16a34a" }} />
      </div>
      <div className="flex-1">
        <p className="text-sm font-semibold text-green-800 dark:text-green-300">{title}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{message}</p>
      </div>
      <button
        onClick={onClose}
        className="text-gray-400 hover:text-gray-600 transition-colors mt-0.5"
      >
        <i className="ti ti-x" style={{ fontSize: 13 }} />
      </button>
      <div
        className="absolute bottom-0 left-0 h-0.5 bg-green-500 rounded-full"
        style={{ animation: "toastBar 4s linear forwards" }}
      />
      <style>{`
        @keyframes toastIn  { from { opacity:0; transform:translateY(12px) scale(0.95) } to { opacity:1; transform:none } }
        @keyframes toastBar { from { width:100% } to { width:0% } }
      `}</style>
    </div>,
    document.body
  );
}

// ── Drawer (used for Create / Edit form) ──────────────────────────────────────

function Drawer({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return createPortal(
    <div
      className="fixed inset-0 z-[500] flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ animation: "overlayIn 0.2s ease both" }}
    >
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div
        className="relative z-10 w-full sm:w-[520px] max-h-[92vh] bg-white dark:bg-gray-900 rounded-t-3xl sm:rounded-2xl border border-gray-200 dark:border-gray-700 shadow-2xl flex flex-col"
        style={{ animation: "panelIn 0.25s cubic-bezier(0.34,1.56,0.64,1) both" }}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">{title}</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            <i className="ti ti-x" style={{ fontSize: 15 }} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </div>
      <style>{`
        @keyframes overlayIn { from { opacity:0 } to { opacity:1 } }
        @keyframes panelIn   { from { opacity:0; transform:translateY(20px) scale(0.97) } to { opacity:1; transform:none } }
      `}</style>
    </div>,
    document.body
  );
}

// ── Empty state ───────────────────────────────────────────────────────────────

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <div className="w-14 h-14 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
        <i className="ti ti-discount" style={{ fontSize: 26, color: "#9CA3AF" }} />
      </div>
      <p className="text-sm text-gray-400">{message}</p>
    </div>
  );
}

// ── Promotion row ─────────────────────────────────────────────────────────────

function PromotionRow({
  promo,
  onClick,
}: {
  promo: Promotion;
  onClick: () => void;
}) {
  const cfg = PROMOTION_TYPE_CONFIG[promo.promotionType];
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-4 px-4 py-3.5 hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors text-left group border-b border-gray-100 dark:border-gray-800 last:border-0"
    >
      <div
        className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
        style={{ background: `${cfg.color}18` }}
      >
        <i className={`ti ${cfg.icon}`} style={{ fontSize: 16, color: cfg.color }} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-gray-800 dark:text-white truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
            {promo.title}
          </p>
          <StatusBadge status={promo.status} />
        </div>
        <div className="flex items-center gap-3 mt-0.5">
          <span className="text-xs text-gray-400">{cfg.label}</span>
          {(promo.startDate || promo.endDate) && (
            <span className="text-xs text-gray-400">
              {promo.startDate ?? "—"} → {promo.endDate ?? "—"}
            </span>
          )}
          {promo.discountValue && (
            <span className="text-xs font-semibold" style={{ color: cfg.color }}>
              {promo.discountValue}% off
            </span>
          )}
          {promo.voucherCode && (
            <code className="text-xs font-mono bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded text-gray-600 dark:text-gray-400">
              {promo.voucherCode}
            </code>
          )}
        </div>
      </div>
      <i
        className="ti ti-chevron-right text-gray-300 dark:text-gray-600 group-hover:text-gray-400 transition-colors flex-shrink-0"
        style={{ fontSize: 14 }}
      />
    </button>
  );
}

// ── Tab config ────────────────────────────────────────────────────────────────

const TAB_CONFIG: {
  key: Tab;
  label: string;
  count?: (l: Promotion[]) => number;
}[] = [
  { key: "all",          label: "All",          count: (l) => l.filter((p) => p.status === "active").length      },
  { key: "draft",        label: "Drafts",       count: (l) => l.filter((p) => p.status === "draft").length       },
  { key: "accomplished", label: "Accomplished", count: (l) => l.filter((p) => p.status === "accomplished").length },
  { key: "cancelled",    label: "Cancelled",    count: (l) => l.filter((p) => p.status === "cancelled").length   },
];

// ── Page ──────────────────────────────────────────────────────────────────────

export default function ViewPromotions() {
  const [promotions, setPromotions] = useState<Promotion[]>(PROMOTIONS_DATA);
  const [activeTab,  setActiveTab]  = useState<Tab>("all");
  const [search,     setSearch]     = useState("");
  const [isLoading,  setIsLoading]  = useState(true);

  // ── Modal state ──
  // Detail: slide-out panel (PromotionDetail — kept for rich view)
  const [selected,   setSelected]   = useState<Promotion | null>(null);

  // Detail modal: new card-style modal (StorePromotionDetailModal)
  const [detailModal, setDetailModal] = useState<Promotion | null>(null);

  // Edit modal
  const [editing,    setEditing]    = useState<Promotion | null>(null);

  // Create modal
  const [showCreate, setShowCreate] = useState(false);

  // Delete/cancel modal — reusing DeleteStorePromotionModal for cancel confirmation
  const [cancelling, setCancelling] = useState<Promotion | null>(null);

  // Toast
  const [toast, setToast] = useState<{ title: string; message: string } | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setIsLoading(false), 800);
    return () => clearTimeout(t);
  }, []);

  // ── Filtered list ──
  const filtered = promotions.filter((p) => {
    const matchTab =
      activeTab === "all"          ? p.status === "active"        :
      activeTab === "draft"        ? p.status === "draft"         :
      activeTab === "accomplished" ? p.status === "accomplished"  :
      activeTab === "cancelled"    ? p.status === "cancelled"     : true;
    const q = search.toLowerCase();
    return matchTab && (!q || p.title.toLowerCase().includes(q) || (p.description ?? "").toLowerCase().includes(q));
  });

  // ── Handlers ──

  // CreateStorePromotionModal calls onCreate(payload): boolean
  function handleCreate(payload: CreateStorePromotionPayload): boolean {
    try {
      setPromotions((prev) => [
        {
          id:        `promo-${Date.now()}`,
          createdAt: new Date().toISOString(),
          createdBy: "Admin",
          ...payload,
        },
        ...prev,
      ]);
      setToast({
        title:   payload.status === "draft" ? "Draft saved" : "Promotion created",
        message: `"${payload.title}" has been ${payload.status === "draft" ? "saved as a draft" : "created and activated"}.`,
      });
      return true;
    } catch {
      return false;
    }
  }

  // EditStorePromotionModal calls onSave(updated: StorePromotion)
  function handleSave(updated: Promotion) {
    setPromotions((prev) =>
      prev.map((x) => (x.id === updated.id ? updated : x))
    );
    setEditing(null);
    setToast({
      title:   "Promotion updated",
      message: `"${updated.title}" has been updated.`,
    });
  }

  // DeleteStorePromotionModal calls onConfirm() — we use it as a cancel confirmation
  function handleCancelConfirm() {
    if (!cancelling) return;
    setPromotions((prev) =>
      prev.map((x) =>
        x.id === cancelling.id
          ? { ...x, status: "cancelled", cancelledAt: new Date().toISOString() }
          : x
      )
    );
    const title = cancelling.title;
    setCancelling(null);
    // Also close detail if the cancelled promo is open
    setSelected((prev) => (prev?.id === cancelling?.id ? null : prev));
    setDetailModal((prev) => (prev?.id === cancelling?.id ? null : prev));
    setToast({ title: "Promotion cancelled", message: `"${title}" has been cancelled.` });
  }

  if (isLoading) return <PromotionsSkeleton />;

  return (
    <div className="flex flex-col h-full" style={{ animation: "tabFadeIn 0.25s ease both" }}>

      {/* ── Page Header ── */}
      <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
        <div>
          <h1 className="text-xl font-semibold text-gray-900 dark:text-white">Promotions</h1>
          <p className="text-sm text-gray-400 mt-0.5">Manage discounts, vouchers &amp; deals</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl bg-blue-500 hover:bg-blue-600 text-white transition-colors"
        >
          <i className="ti ti-plus" style={{ fontSize: 14 }} />New Promotion
        </button>
      </div>

      {/* ── Tabs ── */}
      <div className="flex items-center gap-1 px-6 pt-3 border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
        {TAB_CONFIG.map((tab) => {
          const count  = tab.count?.(promotions) ?? 0;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => { setActiveTab(tab.key); setSearch(""); }}
              className={`flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
                active
                  ? "border-blue-500 text-blue-600 dark:text-blue-400"
                  : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
              }`}
            >
              {tab.label}
              {count > 0 && (
                <span
                  className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                    active
                      ? "bg-blue-100 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400"
                      : "bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400"
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ── Search ── */}
      <div className="px-6 py-3 flex-shrink-0">
        <div className="relative max-w-xs">
          <i
            className="ti ti-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
            style={{ fontSize: 13 }}
          />
          <input
            type="text"
            placeholder="Search promotions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
          />
        </div>
      </div>

      {/* ── List ── */}
      <div className="flex-1 overflow-y-auto px-6 pb-6">
        <div className="rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden bg-white dark:bg-gray-900">
          {filtered.length === 0 ? (
            <EmptyState
              message={
                search
                  ? "No promotions match your search."
                  : "No promotions in this category."
              }
            />
          ) : (
            filtered.map((p) => (
              <PromotionRow
                key={p.id}
                promo={p}
                // Clicking a row opens the NEW StorePromotionDetailModal
                onClick={() => setDetailModal(p)}
              />
            ))
          )}
        </div>
      </div>

      {/* ══ Modals (Doc 5) ══════════════════════════════════════════════════ */}

      {/* Detail modal — card style */}
      {detailModal && (
        <StorePromotionDetailModal
          promotion={detailModal}
          onClose={() => setDetailModal(null)}
        />
      )}

      {/* Create modal — multi-step form */}
      {showCreate && (
        <CreateStorePromotionModal
          onClose={() => setShowCreate(false)}
          onCreate={handleCreate}
        />
      )}

      {/* Edit modal */}
      {editing && (
        <EditStorePromotionModal
          promotion={editing}
          onSave={handleSave}
          onClose={() => setEditing(null)}
        />
      )}

      {/* Cancel/delete confirmation modal */}
      {cancelling && (
        <DeleteStorePromotionModal
          name={cancelling.title}
          onConfirm={handleCancelConfirm}
          onCancel={() => setCancelling(null)}
        />
      )}

      {/* ── Slide-out PromotionDetail panel (kept for rich view from detail modal) ── */}
      {selected && (
        <PromotionDetail
          promotion={selected}
          onClose={() => setSelected(null)}
          onEdit={(p) => {
            setSelected(null);
            setEditing(p);
          }}
          onCancel={(p) => {
            setSelected(null);
            setCancelling(p);
          }}
        />
      )}

      {/* ── Drawer for legacy PromotionForm (no longer the primary create path) ── */}
      {/* ── Toast ── */}
      {toast && (
        <Toast
          title={toast.title}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}

      <style>{`
        @keyframes tabFadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}