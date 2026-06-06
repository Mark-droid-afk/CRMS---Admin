import type { TicketStatus, TicketType } from "@/components/types";

export const STATUS_CFG: Record<TicketStatus, { label: string; bg: string; color: string; dot: string }> = {
  unread:   { label: "Unread",   bg: "#EEEDFE", color: "#3C3489", dot: "#7F77DD" },
  read:     { label: "Read",     bg: "#E6F1FB", color: "#0C447C", dot: "#378ADD" },
  open:     { label: "Open",     bg: "#FAEEDA", color: "#854F0B", dot: "#EF9F27" },
  resolved: { label: "Resolved", bg: "#EAF3DE", color: "#3B6D11", dot: "#639922" },
};

export const TYPE_CFG: Record<TicketType, { label: string; bg: string; color: string }> = {
  inquiry: { label: "Inquiry", bg: "#EEEDFE", color: "#3C3489" },
  request: { label: "Request", bg: "#EAF3DE", color: "#3B6D11" },
  concern: { label: "Concern", bg: "#FAEEDA", color: "#854F0B" },
};