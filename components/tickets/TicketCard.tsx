import React from "react";
import { Ticket } from "./types";
import { PRIORITY_COLORS, PRIORITY_LABELS } from "./constants";
import TicketStatusBadge from "./TicketStatusBadge";

interface TicketCardProps {
  ticket: Ticket;
  currentUserId: string;
  onView: (ticket: Ticket) => void;
  onClaim: (ticketId: string) => void;
  onUnclaim: (ticketId: string) => void;
  onMessage?: (conversationId: string) => void;
  onConfirmClaim?: (ticketId: string) => void;
  onConfirmUnclaim?: (ticketId: string) => void;
}

const TicketCard: React.FC<TicketCardProps> = ({
  ticket,
  currentUserId,
  onView,
  onClaim,
  onUnclaim,
  onMessage,
  onConfirmClaim,
  onConfirmUnclaim,
}) => {
  const isClaimedByMe = ticket.assignedTo === currentUserId;
  const isAvailable =
    ticket.status === "available" || ticket.status === "unclaimed";
  const isCompleted = ticket.status === "completed";

  const formattedDate = new Date(ticket.updatedAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const handleClaim = () =>
    onConfirmClaim ? onConfirmClaim(ticket.id) : onClaim(ticket.id);
  const handleUnclaim = () =>
    onConfirmUnclaim ? onConfirmUnclaim(ticket.id) : onUnclaim(ticket.id);

  return (
    <div
      className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow cursor-pointer dark:bg-gray-800 dark:border-gray-700"
      onClick={() => onView(ticket)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="text-xs font-mono text-gray-400">{ticket.id}</span>
            <TicketStatusBadge status={ticket.status} />
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${PRIORITY_COLORS[ticket.priority]}`}
            >
              {PRIORITY_LABELS[ticket.priority]}
            </span>
          </div>

          <h3 className="text-sm font-semibold text-gray-800 truncate mb-1 dark:text-gray-200">
            {ticket.title}
          </h3>

          <p className="text-xs text-gray-500 line-clamp-2 mb-2 dark:text-gray-400">
            {ticket.description}
          </p>

          <div className="flex items-center gap-3 text-xs text-gray-400 flex-wrap dark:text-gray-400">
            <span>{ticket.customerName}</span>
            <span>·</span>
            <span>{ticket.category}</span>
            <span>·</span>
            <span>{formattedDate}</span>
          </div>
        </div>
      </div>

      <div
        className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-100 dark:border-gray-500 flex-wrap justify-end dark:mt-4 dark:pt-4"
        onClick={(e) => e.stopPropagation()}
      >
        {isAvailable && (
          <button
            onClick={handleClaim}
            className="text-xs px-3 py-1.5 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors font-medium"
          >
            Claim
          </button>
        )}

        {isClaimedByMe && !isCompleted && (
          <button
            onClick={handleUnclaim}
            className="text-xs px-3 py-1.5 border border-gray-300 text-gray-600 rounded hover:bg-gray-50 transition-colors font-medium dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-600"
          >
            Unclaim
          </button>
        )}

        {ticket.conversationId && onMessage && (
          <button
            onClick={() => onMessage(ticket.conversationId!)}
            className="text-xs px-3 py-1.5 border border-gray-300 text-gray-600 rounded hover:bg-gray-50 transition-colors font-medium flex items-center gap-1 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-600"
          >
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
            Message
          </button>
        )}

        <button
          onClick={() => onView(ticket)}
          className="text-xs px-3 py-1.5 border border-gray-300 text-gray-600 rounded hover:bg-gray-50 transition-colors font-medium ml-auto dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-600"
        >
          View Details
        </button>
      </div>
    </div>
  );
};

export default TicketCard;