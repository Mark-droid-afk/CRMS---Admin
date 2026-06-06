"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import {
  Ticket,
  TicketTab,
  TICKET_TABS,
  TicketList,
  TicketDetail,
} from "../components/tickets";
import { TicketsSkeleton } from "@/components/shared/LoadingScreen";
import { MOCK_TICKETS, MOCK_CURRENT_USER_ID } from "@/components/tickets/constants";

type ToastVariant = "success" | "error";

function Toast({
  open, message, variant, onClose,
}: {
  open: boolean; message: string; variant: ToastVariant; onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(onClose, 3500);
    return () => clearTimeout(t);
  }, [open, onClose]);

  if (!open) return null;

  const isSuccess = variant === "success";

  return createPortal(
    <div
      className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[70] flex items-center gap-3 px-4 py-3 rounded-xl border text-sm font-medium shadow-lg transition-all
        ${isSuccess
          ? "bg-green-50 border-green-200 text-green-800 dark:bg-green-900/30 dark:border-green-700 dark:text-green-300"
          : "bg-red-50 border-red-200 text-red-800 dark:bg-red-900/30 dark:border-red-700 dark:text-red-300"
        }`}
      style={{ animation: "toastIn 0.25s cubic-bezier(0.34,1.56,0.64,1) both" }}
    >
      {isSuccess ? (
        <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
      ) : (
        <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      )}
      {message}
      <button onClick={onClose} className="ml-1 opacity-60 hover:opacity-100 transition-opacity">
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
      <style>{`@keyframes toastIn { from { opacity: 0; transform: translateX(-50%) translateY(12px) } to { opacity: 1; transform: translateX(-50%) translateY(0) } }`}</style>
    </div>,
    document.body
  );
}

function ConfirmDialog({
  open, title, message, confirmLabel = "Confirm", cancelLabel = "Cancel",
  variant = "default", onConfirm, onCancel,
}: {
  open: boolean; title: string; message: string;
  confirmLabel?: string; cancelLabel?: string;
  variant?: "default" | "danger";
  onConfirm: () => void; onCancel: () => void;
}) {
  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      style={{ animation: "overlayIn 0.15s ease both" }}
    >
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onCancel} />
      <div
        className="relative z-10 w-full max-w-sm bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-2xl p-6 flex flex-col gap-4"
        style={{ animation: "panelIn 0.2s cubic-bezier(0.34,1.56,0.64,1) both" }}
      >
        <div className="flex flex-col gap-1.5">
          <h3 className="text-base font-semibold text-gray-900 dark:text-white">{title}</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">{message}</p>
        </div>
        <div className="flex items-center justify-end gap-2 pt-1">
          <button onClick={onCancel}
            className="px-4 py-2 text-sm font-medium border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
            {cancelLabel}
          </button>
          <button onClick={onConfirm}
            className={`px-4 py-2 text-sm font-semibold rounded-xl transition-colors ${
              variant === "danger"
                ? "bg-red-600 text-white hover:bg-red-700"
                : "bg-blue-600 text-white hover:bg-blue-700"
            }`}>
            {confirmLabel}
          </button>
        </div>
      </div>
      <style>{`
        @keyframes overlayIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes panelIn   { from { opacity: 0; transform: scale(0.95) } to { opacity: 1; transform: none } }
      `}</style>
    </div>,
    document.body
  );
}

type ConfirmState = {
  open: boolean;
  ticketId: string;
  action: "claim" | "unclaim";
};

export default function ViewTickets() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TicketTab>(TICKET_TABS.AVAILABLE);
  const [tickets, setTickets] = useState<Ticket[]>(MOCK_TICKETS);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [confirm, setConfirm] = useState<ConfirmState>({
    open: false, ticketId: "", action: "claim",
  });
  const [toast, setToast] = useState({ open: false, message: "", variant: "success" as ToastVariant });

  useEffect(() => { const t = setTimeout(() => setIsLoading(false), 800); return () => clearTimeout(t); }, []);

  const currentUserId = MOCK_CURRENT_USER_ID;

  const availableTickets = useMemo(() => tickets.filter((t) => t.status === "available" || t.status === "unclaimed"), [tickets]);
  const claimedTickets   = useMemo(() => tickets.filter((t) => t.status === "claimed" && t.assignedTo === currentUserId), [tickets, currentUserId]);
  const completedTickets = useMemo(() => tickets.filter((t) => t.status === "completed" && t.assignedTo === currentUserId), [tickets, currentUserId]);

  const showToast = useCallback((message: string, variant: ToastVariant) => {
    setToast({ open: true, message, variant });
  }, []);

  const handleClaim = useCallback((ticketId: string) => {
    try {
      setTickets((prev) => prev.map((t) =>
        t.id === ticketId ? { ...t, status: "claimed", assignedTo: currentUserId, updatedAt: new Date().toISOString() } : t
      ));
      showToast("Ticket claimed successfully.", "success");
    } catch {
      showToast("Failed to claim ticket. Please try again.", "error");
    }
  }, [currentUserId, showToast]);

  const handleUnclaim = useCallback((ticketId: string) => {
    try {
      setTickets((prev) => prev.map((t) =>
        t.id === ticketId ? { ...t, status: "available", assignedTo: undefined, updatedAt: new Date().toISOString() } : t
      ));
      showToast("Ticket unclaimed.", "success");
    } catch {
      showToast("Failed to unclaim ticket. Please try again.", "error");
    }
  }, [showToast]);

  const handleConfirmClaim = useCallback((ticketId: string) => {
    setConfirm({ open: true, ticketId, action: "claim" });
  }, []);

  const handleConfirmUnclaim = useCallback((ticketId: string) => {
    setConfirm({ open: true, ticketId, action: "unclaim" });
  }, []);

  const handleConfirmSubmit = useCallback(() => {
    const { ticketId, action } = confirm;
    setConfirm((prev) => ({ ...prev, open: false }));
    if (action === "claim") handleClaim(ticketId);
    else handleUnclaim(ticketId);
  }, [confirm, handleClaim, handleUnclaim]);

  const handleConfirmCancel = useCallback(() => {
    setConfirm((prev) => ({ ...prev, open: false }));
  }, []);

  const handleMessage = (conversationId: string) => { router.push(`/support?conversation=${conversationId}`); };

  const tabs: { key: TicketTab; label: string; count: number }[] = [
    { key: TICKET_TABS.AVAILABLE, label: "Available", count: availableTickets.length },
    { key: TICKET_TABS.CLAIMED,   label: "Claimed",   count: claimedTickets.length   },
    { key: TICKET_TABS.COMPLETED, label: "Completed", count: completedTickets.length },
  ];

  const currentTickets =
    activeTab === TICKET_TABS.AVAILABLE ? availableTickets :
    activeTab === TICKET_TABS.CLAIMED   ? claimedTickets   :
    completedTickets;

  const emptyMessages: Record<TicketTab, string> = {
    available: "No available tickets at the moment.",
    claimed:   "You have no claimed tickets.",
    completed: "No completed tickets yet.",
  };

  if (isLoading) return <TicketsSkeleton />;

  const confirmIsClaim = confirm.action === "claim";

  return (
    <div className="flex flex-col h-full" style={{ animation: "tabFadeIn 0.25s ease both" }}>
      <div className="px-6 pt-6 pb-1 flex-shrink-0 dark:border-gray-700">
        <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Support Tickets</h1>
        <p className="text-sm text-gray-500 mt-0.5 dark:text-gray-400">Manage and respond to customer support requests</p>
      </div>

      <div className="px-6 border-b border-gray-200 flex-shrink-0 dark:border-gray-700">
        <div className="flex gap-0">
          {tabs.map((tab) => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)}
              className={`relative px-4 py-3 text-sm font-medium transition-colors border-b-2 -mb-px flex items-center gap-1.5 ${
                activeTab === tab.key ? "border-blue-600 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-700"
              }`}>
              {tab.label}
              <span className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-xs font-semibold ${
                activeTab === tab.key ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-500"
              }`}>{tab.count}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-4">
        <TicketList
          tickets={currentTickets}
          currentUserId={currentUserId}
          emptyMessage={emptyMessages[activeTab]}
          onView={(ticket) => setSelectedTicket(ticket)}
          onClaim={handleClaim}
          onUnclaim={handleUnclaim}
          onMessage={handleMessage}
          onConfirmClaim={handleConfirmClaim}
          onConfirmUnclaim={handleConfirmUnclaim}
        />
      </div>

      {selectedTicket && (
        <TicketDetail
          ticket={selectedTicket}
          currentUserId={currentUserId}
          onClose={() => setSelectedTicket(null)}
          onClaim={handleClaim}
          onUnclaim={handleUnclaim}
          onMessage={handleMessage}
          onConfirmClaim={handleConfirmClaim}
          onConfirmUnclaim={handleConfirmUnclaim}
        />
      )}

      <ConfirmDialog
        open={confirm.open}
        title={confirmIsClaim ? "Claim this ticket?" : "Unclaim this ticket?"}
        message={
          confirmIsClaim
            ? "This ticket will be assigned to you. You can unclaim it at any time."
            : "This ticket will be released back to the available queue."
        }
        confirmLabel={confirmIsClaim ? "Yes, claim it" : "Yes, unclaim it"}
        cancelLabel="Cancel"
        variant={confirmIsClaim ? "default" : "danger"}
        onConfirm={handleConfirmSubmit}
        onCancel={handleConfirmCancel}
      />

      <Toast
        open={toast.open}
        message={toast.message}
        variant={toast.variant}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
      />

      <style>{`
        @keyframes tabFadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}