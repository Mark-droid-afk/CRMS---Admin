"use client";

import type { CustomerStatus, OrderStatus, ConcernStatus, PromotionStatus } from "./types";
type AnyStatus = CustomerStatus | OrderStatus | ConcernStatus | PromotionStatus | "running" | "stopped";

const CONFIG: Record<string, { bg: string; color: string; label: string }> = {
  vip:        { bg: "#FAEEDA", color: "#854F0B", label: "VIP"          },
  active:     { bg: "#EAF3DE", color: "#3B6D11", label: "Active"       },
  inactive:   { bg: "#F1EFE8", color: "#5F5E5A", label: "Inactive"     },
  delivered:  { bg: "#EAF3DE", color: "#3B6D11", label: "Delivered"    },
  processing: { bg: "#E6F1FB", color: "#185FA5", label: "Processing"   },
  refunded:   { bg: "#FAEEDA", color: "#854F0B", label: "Refunded"     },
  pending:    { bg: "#FAEEDA", color: "#854F0B", label: "Pending"      },
  resolved:   { bg: "#EAF3DE", color: "#3B6D11", label: "Resolved"     },
  review:     { bg: "#E6F1FB", color: "#185FA5", label: "Under Review" },
  draft:      { bg: "#F1EFE8", color: "#5F5E5A", label: "Draft"        },
  scheduled:  { bg: "#E6F1FB", color: "#185FA5", label: "Scheduled"    },
  sent:       { bg: "#EAF3DE", color: "#3B6D11", label: "Sent"         },
  running:    { bg: "#DCFCE7", color: "#15803D", label: "Running"      },
  stopped:    { bg: "#FDECEA", color: "#B91C1C", label: "Stopped"      },
  failed:     { bg: "#FDECEA", color: "#B91C1C", label: "Failed"       },
};

interface StatusBadgeProps {
  status: AnyStatus;
  size?: "sm" | "md";
}

export function StatusBadge({ status, size = "sm" }: StatusBadgeProps) {
  const cfg      = CONFIG[status] ?? { bg: "#F1EFE8", color: "#5F5E5A", label: status };
  const fontSize = size === "sm" ? "11px" : "12px";
  const padding  = size === "sm" ? "2px 8px" : "3px 10px";
  return (
    <span
      style={{
        fontSize,
        fontWeight: 500,
        padding,
        borderRadius: "100px",
        background: cfg.bg,
        color: cfg.color,
        display: "inline-flex",
        alignItems: "center",
        whiteSpace: "nowrap",
      }}
    >
      {cfg.label}
    </span>
  );
}