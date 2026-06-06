"use client";

import type { TicketMessageExt } from "./types";
import { formatTime } from "./helpers";

interface MessageBubbleProps {
  msg: TicketMessageExt;
}

export default function MessageBubble({ msg }: MessageBubbleProps) {
  const isAdmin = msg.sender === "admin";
  const hasText = msg.text.trim().length > 0;
  const atts    = msg.attachments ?? [];

  return (
    <div className={`flex gap-3 ${isAdmin ? "flex-row-reverse items-end" : "flex-row"}`}>
      <div className={`max-w-[85%] sm:max-w-[72%] flex flex-col gap-1.5 ${isAdmin ? "items-end" : "items-start"}`}>

        {hasText && (
          <div className={`px-3 sm:px-4 py-2.5 sm:py-3 text-sm leading-relaxed flex items-start gap-2.5 ${
            isAdmin
              ? "bg-brand-500 text-white rounded-2xl rounded-br-sm"
              : "bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-100 rounded-2xl rounded-bl-sm"
          }`}>
            {isAdmin && (
              <i className="ti ti-headset flex-shrink-0 mt-0.5" style={{ fontSize: 14, opacity: 0.85 }} />
            )}
            <span>{msg.text}</span>
          </div>
        )}

        {atts.map((a) =>
          a.type === "image" ? (
            <div
              key={a.id}
              className={`rounded-2xl overflow-hidden border border-white/20 shadow-sm ${isAdmin ? "rounded-br-sm" : "rounded-bl-sm"}`}
              style={{ maxWidth: 220 }}
            >
              <img src={a.dataUrl} alt={a.name} className="block w-full h-auto object-cover" style={{ maxHeight: 180 }} />
            </div>
          ) : (
            <div
              key={a.id}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-sm font-medium shadow-sm ${
                isAdmin
                  ? "bg-brand-600 text-white rounded-br-sm"
                  : "bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 rounded-bl-sm"
              }`}
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${isAdmin ? "bg-white/20" : "bg-gray-100 dark:bg-gray-700"}`}>
                <i className="ti ti-file-description" style={{ fontSize: 15, color: isAdmin ? "#fff" : "#6b7280" }} />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold max-w-[130px]">{a.name}</p>
                <p className={`text-[10px] mt-0.5 ${isAdmin ? "text-white/60" : "text-gray-400"}`}>Attachment</p>
              </div>
            </div>
          )
        )}

        <span className="text-[10px] text-gray-400 dark:text-gray-500 px-1 flex items-center gap-1">
          {formatTime(msg.timestamp)}
          {isAdmin && (
            <i
              className={`ti ${msg.read ? "ti-checks" : "ti-check"}`}
              style={{ fontSize: 11, color: msg.read ? "#465fff" : undefined }}
            />
          )}
        </span>
      </div>
    </div>
  );
}