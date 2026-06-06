"use client";

import type { CustomerStatus, OrderStatus, ConcernStatus, PromotionStatus } from "@/components/types";
type AnyStatus = CustomerStatus | OrderStatus | ConcernStatus | PromotionStatus | string;

const CONFIG: Record<string, { bg: string; color: string; label: string }> = {
  // Customer
  vip:          { bg: "#FAEEDA", color: "#854F0B", label: "VIP"          },
  active:       { bg: "#EAF3DE", color: "#3B6D11", label: "Active"       },
  inactive:     { bg: "#F1EFE8", color: "#5F5E5A", label: "Inactive"     },
  // Orders
  delivered:    { bg: "#EAF3DE", color: "#3B6D11", label: "Delivered"    },
  processing:   { bg: "#E6F1FB", color: "#185FA5", label: "Processing"   },
  refunded:     { bg: "#FAEEDA", color: "#854F0B", label: "Refunded"     },
  // Concerns
  pending:      { bg: "#FAEEDA", color: "#854F0B", label: "Pending"      },
  resolved:     { bg: "#EAF3DE", color: "#3B6D11", label: "Resolved"     },
  review:       { bg: "#E6F1FB", color: "#185FA5", label: "Under Review" },
  // Promotions — standalone
  draft:        { bg: "#F3F4F6", color: "#6B7280", label: "Draft"        },
  actives:       { bg: "#ECFDF5", color: "#065F46", label: "Active"       },
  accomplished: { bg: "#EEF2FF", color: "#4338CA", label: "Accomplished" },
  cancelled:    { bg: "#FEF2F2", color: "#B91C1C", label: "Cancelled",   },
  // Promotions — campaign statuses
  scheduled:    { bg: "#EFF6FF", color: "#1D4ED8", label: "Scheduled"    },
  running:      { bg: "#ECFDF5", color: "#065F46", label: "Running"      },
  stopped:      { bg: "#FEF2F2", color: "#B91C1C", label: "Stopped"      },
  ended:        { bg: "#F5F3FF", color: "#5B21B6", label: "Ended",       },
};

interface StatusBadgeProps {
  status: AnyStatus;
  size?:  "sm" | "md";
  showDot?: boolean;
}

export function StatusBadge({ status, size = "sm", showDot = false }: StatusBadgeProps) {
  const cfg = CONFIG[status] ?? { bg: "#F3F4F6", color: "#6B7280", label: status, dot: "#9CA3AF" };
  const fontSize = size === "sm" ? "11px" : "12px";
  const padding  = size === "sm" ? "2px 8px" : "3px 10px";
 
  return (
    <span
      style={{
        fontSize,
        fontWeight: 600,
        padding,
        borderRadius: "100px",
        background: cfg.bg,
        color: cfg.color,
        display: "inline-flex",
        alignItems: "center",
        gap: showDot ? "5px" : 0,
        whiteSpace: "nowrap",
        letterSpacing: "0.01em",
      }}
    >
      {showDot && (
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: "50%",
            flexShrink: 0,
          }}
        />
      )}
      {cfg.label}
    </span>
  );
}