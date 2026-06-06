import React from "react";
import { Ticket } from "./types";
import TicketCard from "./TicketCard";

interface TicketListProps {
  tickets: Ticket[];
  currentUserId: string;
  emptyMessage: string;
  onView: (ticket: Ticket) => void;
  onClaim: (ticketId: string) => void;
  onUnclaim: (ticketId: string) => void;
  onMessage?: (conversationId: string) => void;
  onConfirmClaim?: (ticketId: string) => void;
  onConfirmUnclaim?: (ticketId: string) => void;
}

const TicketList: React.FC<TicketListProps> = ({
  tickets,
  currentUserId,
  emptyMessage,
  onView,
  onClaim,
  onUnclaim,
  onMessage,
  onConfirmClaim,
  onConfirmUnclaim,
}) => {
  if (tickets.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center text-gray-500 dark:text-gray-400">
        <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mb-3 dark:bg-gray-700">
          <svg className="w-6 h-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
        </div>
        <p className="text-sm text-gray-500 dark:text-gray-400">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {tickets.map((ticket) => (
        <TicketCard
          key={ticket.id}
          ticket={ticket}
          currentUserId={currentUserId}
          onView={onView}
          onClaim={onClaim}
          onUnclaim={onUnclaim}
          onMessage={onMessage}
          onConfirmClaim={onConfirmClaim}
          onConfirmUnclaim={onConfirmUnclaim}
        />
      ))}
    </div>
  );
};

export default TicketList;