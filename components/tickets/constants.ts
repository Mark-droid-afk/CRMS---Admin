import { Ticket, TICKET_TABS } from "./types";

export type TicketTab = (typeof TICKET_TABS)[keyof typeof TICKET_TABS];

export const PRIORITY_LABELS: Record<string, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

export const PRIORITY_COLORS: Record<string, string> = {
  low: "bg-gray-100 text-gray-600",
  medium: "bg-blue-100 text-blue-700",
  high: "bg-orange-100 text-orange-700",
  urgent: "bg-red-100 text-red-700",
};

export const STATUS_COLORS: Record<string, string> = {
  unclaimed: "bg-yellow-100 text-yellow-700",
  available: "bg-green-100 text-green-700",
  claimed: "bg-blue-100 text-blue-700",
  completed: "bg-gray-100 text-gray-500",
};

export const MOCK_CURRENT_USER_ID = "user-001";

export const MOCK_TICKETS: Ticket[] = [
  {
    id: "TKT-001",
    title: "Cannot access account dashboard",
    description:
      "Customer reports being unable to log in to their account dashboard since the last update. They have tried resetting their password but the issue persists.",
    status: "available",
    priority: "high",
    category: "Technical Support",
    customerId: "cust-101",
    customerName: "Alice Santos",
    customerEmail: "alice.santos@example.com",
    createdAt: "2025-06-04T09:30:00Z",
    updatedAt: "2025-06-04T09:30:00Z",
    conversationId: "conv-001",
    tags: ["login", "dashboard"],
  },
  {
    id: "TKT-002",
    title: "Billing discrepancy on June invoice",
    description:
      "Customer was charged twice for the same subscription period. Requesting a refund for the duplicate charge.",
    status: "unclaimed",
    priority: "urgent",
    category: "Billing",
    customerId: "cust-102",
    customerName: "Ben Cruz",
    customerEmail: "ben.cruz@example.com",
    createdAt: "2025-06-05T11:00:00Z",
    updatedAt: "2025-06-05T11:00:00Z",
    conversationId: "conv-002",
    tags: ["billing", "refund"],
  },
  {
    id: "TKT-003",
    title: "Feature request: dark mode",
    description:
      "Customer would like a dark mode option in the app settings for better usability at night.",
    status: "available",
    priority: "low",
    category: "Feature Request",
    customerId: "cust-103",
    customerName: "Carla Reyes",
    customerEmail: "carla.reyes@example.com",
    createdAt: "2025-06-03T14:20:00Z",
    updatedAt: "2025-06-03T14:20:00Z",
    tags: ["ui", "feature"],
  },
  {
    id: "TKT-004",
    title: "Export to CSV not working",
    description:
      "The export button on the reports page does nothing when clicked. Expected to download a CSV file.",
    status: "claimed",
    priority: "medium",
    category: "Technical Support",
    customerId: "cust-104",
    customerName: "Dan Lim",
    customerEmail: "dan.lim@example.com",
    assignedTo: "user-001",
    createdAt: "2025-06-02T08:00:00Z",
    updatedAt: "2025-06-05T10:00:00Z",
    conversationId: "conv-004",
    tags: ["export", "reports"],
  },
  {
    id: "TKT-005",
    title: "Profile picture not updating",
    description:
      "Customer uploaded a new profile picture but the old one still appears across the platform.",
    status: "claimed",
    priority: "low",
    category: "Account",
    customerId: "cust-105",
    customerName: "Eva Mendoza",
    customerEmail: "eva.mendoza@example.com",
    assignedTo: "user-001",
    createdAt: "2025-06-01T16:45:00Z",
    updatedAt: "2025-06-04T09:00:00Z",
    conversationId: "conv-005",
    tags: ["profile", "account"],
  },
  {
    id: "TKT-006",
    title: "Resolved: password reset email not received",
    description:
      "Customer was not receiving password reset emails. Issue was traced to a spam filter. Resolved by whitelisting the domain.",
    status: "completed",
    priority: "high",
    category: "Account",
    customerId: "cust-106",
    customerName: "Felix Torres",
    customerEmail: "felix.torres@example.com",
    assignedTo: "user-001",
    createdAt: "2025-05-30T10:00:00Z",
    updatedAt: "2025-06-04T14:00:00Z",
    conversationId: "conv-006",
    tags: ["email", "password"],
  },
];

import { useState, useCallback } from "react";
import { ToastState } from "./types";

export function useToast() {
  const [toast, setToast] = useState<ToastState>({
    open: false,
    message: "",
    variant: "success",
  });

  const showToast = useCallback(
    (message: string, variant: "success" | "error") => {
      setToast({ open: true, message, variant });
    },
    []
  );

  const hideToast = useCallback(() => {
    setToast((prev) => ({ ...prev, open: false }));
  }, []);

  return { toast, showToast, hideToast };
}