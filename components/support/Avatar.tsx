"use client";

import { AVATAR_STYLES } from "@/components/data";

interface AvatarProps {
  initials: string;
  index: number;
  size?: number;
}

export default function Avatar({ initials, index, size = 36 }: AvatarProps) {
  const s = AVATAR_STYLES[index % AVATAR_STYLES.length];
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: s.bg,
        color: s.color,
        flexShrink: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: size * 0.33,
        fontWeight: 700,
        letterSpacing: "-0.02em",
      }}
    >
      {initials}
    </div>
  );
}