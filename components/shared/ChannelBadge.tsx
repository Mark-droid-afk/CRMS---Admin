"use client";

import type { MarketingChannel } from "@/components/types";

const CONFIG: Record<string, { color: string; bg: string; icon: string; label: string }> = {
  "in-app":  { color: "#383842", bg: "#EEF2FF", icon: "ti-device-mobile",  label: "In-App"    },
  email:     { color: "#08851b", bg: "#DCFCE7", icon: "ti-mail",            label: "Email"     },
  sms:       { color: "#0891B2", bg: "#ECFEFF", icon: "ti-message",         label: "SMS"       },
  facebook:  { color: "#1877F2", bg: "#EEF4FF", icon: "ti-brand-facebook",  label: "Facebook"  },
  instagram: { color: "#DD2A7B", bg: "#FFF0F5", icon: "ti-brand-instagram", label: "Instagram" },
  tiktok:    { color: "#ff0050", bg: "#F5F5F5", icon: "ti-brand-tiktok",    label: "TikTok"    },
};

interface ChannelBadgeProps {
  channel: MarketingChannel;
  size?: "sm" | "md";
}

export function ChannelBadge({ channel, size = "sm" }: ChannelBadgeProps) {
  const cfg = CONFIG[channel] ?? {
    color: "#6B7280",
    bg: "#F3F4F6",
    icon: "ti-broadcast",
    label: channel,
  };

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: size === "sm" ? 4 : 6,
        fontSize: size === "sm" ? 11 : 12,
        fontWeight: 500,
        padding: size === "sm" ? "2px 8px" : "4px 10px",
        borderRadius: 100,
        background: cfg.bg,
        color: cfg.color,
        whiteSpace: "nowrap",
      }}
    >
      <i className={`ti ${cfg.icon}`} style={{ fontSize: size === "sm" ? 11 : 13 }} />
      {cfg.label}
    </span>
  );
}