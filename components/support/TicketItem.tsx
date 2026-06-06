"use client";

import type { SupportTicket } from "@/components/types";
import { STATUS_CFG } from "./constants";
import { formatDate } from "./helpers";
import Avatar from "./Avatar";

interface TicketItemProps {
  ticket: SupportTicket;
  selected: boolean;
  onClick: () => void;
}

export default function TicketItem({ ticket, selected, onClick }: TicketItemProps) {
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
        {bold && (
          <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-brand-500 border-2 border-white dark:border-gray-900" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 mb-0.5">
          <span className={`text-sm truncate ${bold ? "font-bold text-gray-900 dark:text-white" : "font-semibold text-gray-700 dark:text-gray-200"}`}>
            {ticket.customerName}
          </span>
          <span className="text-[11px] text-gray-400 dark:text-gray-500 flex-shrink-0">
            {formatDate(ticket.updatedAt)}
          </span>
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
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-brand-500 text-white text-[10px] font-bold flex items-center justify-center">
                {unread}
              </span>
            )}
            <span
              className="text-[10px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap"
              style={{ background: cfg.bg, color: cfg.color }}
            >
              {cfg.label}
            </span>
          </div>
        </div>
      </div>
    </button>
  );
}