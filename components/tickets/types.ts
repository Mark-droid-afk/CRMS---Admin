// components/tickets/types.ts

export type TicketStatus   = "unclaimed" | "available" | "claimed" | "completed";
export type TicketPriority = "low" | "medium" | "high" | "urgent";

export interface Ticket {
  id:            string;
  title:         string;
  description:   string;
  status:        TicketStatus;
  priority:      TicketPriority;
  category:      string;
  customerId:    string;
  customerName:  string;
  customerEmail: string;
  assignedTo?:   string;
  createdAt:     string;
  updatedAt:     string;
  conversationId?: string;
  tags?:         string[];
}

export interface ConfirmState {
  open:     boolean;
  ticketId: string;
  action:   "claim" | "unclaim";
  title:    string;
  message:  string;
}

export type TicketTab = "available" | "claimed" | "completed";

export const TICKET_TABS = {
  AVAILABLE: "available",
  CLAIMED: "claimed",
  COMPLETED: "completed",
} as const;

export type ToastState = {
  open: boolean;
  message: string;
  variant: "success" | "error";
};