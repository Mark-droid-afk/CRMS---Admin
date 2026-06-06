"use client";

import { useRef } from "react";
import type { TicketStatus } from "@/components/types";
import type { PendingAttachment } from "./types";

interface ReplyBoxProps {
  status: TicketStatus;
  reply: string;
  setReply: (v: string) => void;
  attachments: PendingAttachment[];
  onSend: () => void;
  onAttach: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveAttachment: (id: string) => void;
  onReopen: () => void;
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
}

export default function ReplyBox({
  status,
  reply,
  setReply,
  attachments,
  onSend,
  onAttach,
  onRemoveAttachment,
  onReopen,
  inputRef,
}: ReplyBoxProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); onSend(); }
  }

  if (status === "resolved") {
    return (
      <div className="px-3 sm:px-6 py-3 sm:py-4 border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 flex-shrink-0 flex items-center justify-between gap-3">
        <p className="text-xs sm:text-sm text-gray-400 dark:text-gray-500">Ticket resolved. Reopen to reply.</p>
        <button
          onClick={onReopen}
          className="px-3 sm:px-4 py-2 text-xs font-semibold rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors whitespace-nowrap flex-shrink-0"
        >
          Reopen
        </button>
      </div>
    );
  }

  return (
    <div className="px-3 sm:px-6 py-3 sm:py-4 border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 flex-shrink-0">
      <div className="flex flex-col gap-2">

        {/* Attachment previews */}
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 px-1">
            {attachments.map((a) => (
              <div key={a.id} className="relative group/att flex-shrink-0">
                {a.type === "image" ? (
                  <div className="w-14 h-14 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800">
                    <img src={a.previewUrl} alt={a.file.name} className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 max-w-[150px]">
                    <i className="ti ti-file text-gray-400 flex-shrink-0" style={{ fontSize: 14 }} />
                    <span className="text-xs text-gray-600 dark:text-gray-300 truncate">{a.file.name}</span>
                  </div>
                )}
                <button
                  onClick={() => onRemoveAttachment(a.id)}
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-gray-800 dark:bg-gray-500 text-white flex items-center justify-center opacity-0 group-hover/att:opacity-100 transition-opacity shadow-sm"
                >
                  <i className="ti ti-x" style={{ fontSize: 9 }} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Input row */}
        <div className="flex gap-2 sm:gap-2.5 items-end">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,.pdf,.doc,.docx,.txt,.xlsx,.csv"
            className="hidden"
            onChange={onAttach}
          />
          <textarea
            ref={inputRef}
            rows={2}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Type a reply… (Enter to send)"
            className="flex-1 text-sm px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-800 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-brand-500/25 focus:border-brand-400 resize-none leading-relaxed transition-all"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={attachments.length >= 5}
            className="h-10 sm:h-11 w-10 sm:w-11 flex items-center justify-center rounded-xl sm:rounded-2xl border border-gray-200 dark:border-gray-700 text-gray-400 hover:text-brand-500 hover:border-brand-400 hover:bg-brand-50 dark:hover:bg-brand-900/20 disabled:opacity-30 disabled:cursor-not-allowed transition-all flex-shrink-0"
            title={attachments.length >= 5 ? "Max 5 files" : "Attach file or image"}
          >
            <i className="ti ti-paperclip" style={{ fontSize: 17 }} />
          </button>
          <button
            onClick={onSend}
            disabled={!reply.trim() && attachments.length === 0}
            className="h-10 sm:h-11 w-10 sm:w-11 flex items-center justify-center rounded-xl sm:rounded-2xl bg-brand-500 hover:bg-brand-600 disabled:opacity-30 disabled:cursor-not-allowed text-white transition-colors flex-shrink-0"
          >
            <i className="ti ti-send" style={{ fontSize: 17 }} />
          </button>
        </div>

      </div>
    </div>
  );
}