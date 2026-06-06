import React from "react";
import { createPortal } from "react-dom";
import { Ticket } from "./types";
import { PRIORITY_COLORS, PRIORITY_LABELS } from "./constants";
import TicketStatusBadge from "./TicketStatusBadge";

interface TicketDetailProps {
  ticket: Ticket | null;
  currentUserId: string;
  onClose: () => void;
  onClaim: (ticketId: string) => void;
  onUnclaim: (ticketId: string) => void;
  onMessage?: (conversationId: string) => void;
  onConfirmClaim?: (ticketId: string) => void;
  onConfirmUnclaim?: (ticketId: string) => void;
}

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[11px] font-semibold uppercase tracking-widest text-gray-400">{label}</span>
      <div className="text-sm text-gray-800 dark:text-gray-100">{children}</div>
    </div>
  );
}

function Divider() {
  return <div className="h-px bg-gray-100 dark:bg-gray-800" />;
}

const TicketDetail: React.FC<TicketDetailProps> = ({
  ticket, currentUserId, onClose, onClaim, onUnclaim, onMessage,
  onConfirmClaim, onConfirmUnclaim,
}) => {
  if (!ticket) return null;

  const isClaimedByMe = ticket.assignedTo === currentUserId;
  const isAvailable = ticket.status === "available" || ticket.status === "unclaimed";
  const isCompleted = ticket.status === "completed";

  const handleClaim = () => {
    if (onConfirmClaim) { onConfirmClaim(ticket.id); onClose(); }
    else { onClaim(ticket.id); onClose(); }
  };
  const handleUnclaim = () => {
    if (onConfirmUnclaim) { onConfirmUnclaim(ticket.id); onClose(); }
    else { onUnclaim(ticket.id); onClose(); }
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleString("en-US", {
      month: "short", day: "numeric", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    });

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ animation: "overlayIn 0.2s ease both" }}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      <div className="relative z-10 w-full sm:w-[480px] max-h-[92vh] bg-white dark:bg-gray-900 rounded-t-3xl sm:rounded-2xl border border-gray-200 dark:border-gray-700 shadow-2xl flex flex-col"
        style={{ animation: "panelIn 0.25s cubic-bezier(0.34,1.56,0.64,1) both" }}>

        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-gray-400">{ticket.id}</span>
            <TicketStatusBadge status={ticket.status} />
          </div>
          <button onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-5">
          <div>
            <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-1">{ticket.title}</h2>
            <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{ticket.description}</p>
          </div>

          <Divider />

          <div className="grid grid-cols-2 gap-4">
            <DetailRow label="Priority">
              <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${PRIORITY_COLORS[ticket.priority]}`}>
                {PRIORITY_LABELS[ticket.priority]}
              </span>
            </DetailRow>
            <DetailRow label="Category"><span className="text-gray-700 dark:text-gray-300">{ticket.category}</span></DetailRow>
            <DetailRow label="Created"><span className="text-gray-700 dark:text-gray-300">{formatDate(ticket.createdAt)}</span></DetailRow>
            <DetailRow label="Last Updated"><span className="text-gray-700 dark:text-gray-300">{formatDate(ticket.updatedAt)}</span></DetailRow>
            {ticket.assignedTo && (
              <DetailRow label="Assigned To">
                <span className="text-gray-700 dark:text-gray-300">
                  {ticket.assignedTo === currentUserId ? "You" : ticket.assignedTo}
                </span>
              </DetailRow>
            )}
          </div>

          {ticket.tags && ticket.tags.length > 0 && (
            <>
              <Divider />
              <DetailRow label="Tags">
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {ticket.tags.map(tag => (
                    <span key={tag} className="px-2 py-0.5 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded text-xs">{tag}</span>
                  ))}
                </div>
              </DetailRow>
            </>
          )}

          <Divider />

          <DetailRow label="Customer">
            <div className="flex items-center gap-3 mt-1">
              <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center text-blue-700 dark:text-blue-300 text-xs font-semibold flex-shrink-0">
                {ticket.customerName.split(" ").map(n => n[0]).join("")}
              </div>
              <div>
                <p className="text-sm font-medium text-gray-800 dark:text-gray-100">{ticket.customerName}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{ticket.customerEmail}</p>
              </div>
            </div>
          </DetailRow>
        </div>

        {(isAvailable || (isClaimedByMe && !isCompleted) || (ticket.conversationId && onMessage)) && (
          <div className="flex items-center gap-2 px-6 py-4 border-t border-gray-100 dark:border-gray-800 flex-shrink-0 flex-wrap">
            {isAvailable && (
              <button onClick={handleClaim}
                className="px-4 py-2.5 bg-blue-600 text-white text-sm rounded-xl hover:bg-blue-700 transition-colors font-semibold">
                Claim Ticket
              </button>
            )}
            {isClaimedByMe && !isCompleted && (
              <button onClick={handleUnclaim}
                className="px-4 py-2.5 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 text-sm rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors font-medium">
                Unclaim
              </button>
            )}
            {ticket.conversationId && onMessage && (
              <button onClick={() => onMessage(ticket.conversationId!)}
                className="px-4 py-2.5 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 text-sm rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors font-medium flex items-center gap-1.5">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                </svg>
                Message
              </button>
            )}
          </div>
        )}
      </div>

      <style>{`
        @keyframes overlayIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes panelIn   { from { opacity: 0; transform: translateY(20px) scale(0.97) } to { opacity: 1; transform: none } }
      `}</style>
    </div>,
    document.body
  );
};

export default TicketDetail;