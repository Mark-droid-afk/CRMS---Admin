import React from "react";
import { TicketStatus } from "./types";
import { STATUS_COLORS } from "./constants";

interface TicketStatusBadgeProps {
  status: TicketStatus;
}

const STATUS_LABELS: Record<TicketStatus, string> = {
  unclaimed: "Unclaimed",
  available: "Available",
  claimed: "Claimed",
  completed: "Completed",
};

const TicketStatusBadge: React.FC<TicketStatusBadgeProps> = ({ status }) => {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
};

export default TicketStatusBadge;