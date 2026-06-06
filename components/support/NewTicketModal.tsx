"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import type { TicketType, TicketChannel } from "@/components/types";
import { TYPE_CFG } from "./constants";

interface NewTicketModalProps {
  onClose: () => void;
  onSubmit: (data: {
    customerName: string;
    subject: string;
    type: TicketType;
    message: string;
    channel: TicketChannel;
  }) => void;
}

export default function NewTicketModal({ onClose, onSubmit }: NewTicketModalProps) {
  const [customerName, setCustomerName] = useState("");
  const [subject, setSubject]           = useState("");
  const [type, setType]                 = useState<TicketType>("inquiry");
  const [message, setMessage]           = useState("");
  const [channel, setChannel]           = useState<TicketChannel>("in-app");
  const [submitted, setSubmitted]       = useState(false);
  const firstInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { firstInputRef.current?.focus(); }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const canSubmit = customerName.trim() && subject.trim() && message.trim();

  function handleSubmit() {
    if (!canSubmit) return;
    setSubmitted(true);
    setTimeout(() => {
      onSubmit({ customerName: customerName.trim(), subject: subject.trim(), type, message: message.trim(), channel });
      onClose();
    }, 900);
  }

  const typeOptions: { value: TicketType; label: string; icon: string }[] = [
    { value: "inquiry", label: "Inquiry", icon: "ti-help-circle" },
    { value: "request", label: "Request", icon: "ti-file-text" },
    { value: "concern", label: "Concern", icon: "ti-alert-circle" },
  ];

  const isDark = typeof document !== "undefined"
    ? document.documentElement.classList.contains("dark")
    : false;

  return createPortal(
    <div className={isDark ? "dark" : ""}>
      <div
        className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4"
        style={{ background: "rgba(0,0,0,0.55)", animation: "backdropIn 0.2s ease both" }}
        onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      >
        <div
          className="w-full sm:max-w-lg bg-white dark:bg-gray-900 sm:rounded-2xl rounded-t-2xl shadow-2xl flex flex-col overflow-hidden max-h-[95dvh] sm:max-h-[90vh]"
          style={{ animation: "modalIn 0.22s cubic-bezier(0.34,1.56,0.64,1) both" }}
        >
          <div className="flex justify-center pt-3 sm:hidden">
            <div className="w-8 h-1 rounded-full bg-gray-200 dark:bg-gray-700" />
          </div>

          <div className="flex items-center justify-between px-5 sm:px-6 py-4 sm:py-5 border-b border-gray-100 dark:border-gray-800">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-brand-50 dark:bg-brand-900/30 flex items-center justify-center">
                <i className="ti ti-ticket text-brand-500" style={{ fontSize: 18 }} />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-900 dark:text-white">New Ticket</h2>
                <p className="text-xs text-gray-400 dark:text-gray-500">Create a new support ticket</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-xl text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
            >
              <i className="ti ti-x" style={{ fontSize: 16 }} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">
                Customer Name <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <i className="ti ti-user absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" style={{ fontSize: 14 }} />
                <input
                  ref={firstInputRef}
                  type="text"
                  placeholder="Full name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-800 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-brand-500/25 focus:border-brand-400 transition-all"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">
                Subject <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <i className="ti ti-message-dots absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" style={{ fontSize: 14 }} />
                <input
                  type="text"
                  placeholder="Briefly describe the issue"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-800 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-brand-500/25 focus:border-brand-400 transition-all"
                />
              </div>
            </div>

            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">Type</label>
                <div className="grid grid-cols-3 gap-2">
                  {typeOptions.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => setType(opt.value)}
                      className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-2.5 rounded-xl border text-xs font-semibold transition-all"
                      style={
                        type === opt.value
                          ? { background: TYPE_CFG[opt.value].bg, borderColor: TYPE_CFG[opt.value].color + "80", color: TYPE_CFG[opt.value].color }
                          : { borderColor: isDark ? "#374151" : "#e5e7eb", color: isDark ? "#6b7280" : "#9ca3af", background: "transparent" }
                      }
                    >
                      <i className={`ti ${opt.icon} flex-shrink-0`} style={{ fontSize: 14 }} />
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">Channel</label>
                <div className="grid grid-cols-2 gap-2">
                  {(["in-app", "email"] as const).map((ch) => (
                    <button
                      key={ch}
                      onClick={() => setChannel(ch)}
                      className="flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-all"
                      style={
                        channel === ch
                          ? { background: "#EEEDFE", borderColor: "#7F77DD80", color: "#3C3489" }
                          : { borderColor: isDark ? "#374151" : "#e5e7eb", color: isDark ? "#6b7280" : "#9ca3af", background: "transparent" }
                      }
                    >
                      <i className={`ti ${ch === "email" ? "ti-mail" : "ti-device-mobile"} flex-shrink-0`} style={{ fontSize: 14 }} />
                      {ch === "in-app" ? "In-app" : "Email"}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">
                Message <span className="text-red-400">*</span>
              </label>
              <textarea
                rows={4}
                placeholder="Describe the issue in detail…"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-4 py-3 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-800 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-brand-500/25 focus:border-brand-400 resize-none leading-relaxed transition-all"
              />
            </div>
          </div>

          <div className="px-5 sm:px-6 py-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between gap-3">
            <p className="text-xs text-gray-400 dark:text-gray-500">
              <span className="text-red-400">*</span> Required
            </p>
            <div className="flex items-center gap-2.5">
              <button
                onClick={onClose}
                className="px-4 py-2 text-sm font-semibold rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={!canSubmit || submitted}
                className="flex items-center gap-2 px-4 sm:px-5 py-2 text-sm font-semibold rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-all shadow-sm"
              >
                {submitted ? (
                  <>
                    <i className="ti ti-circle-check" style={{ fontSize: 15 }} />
                    <span className="hidden sm:inline">Ticket Created!</span>
                    <span className="sm:hidden">Created!</span>
                  </>
                ) : (
                  <>
                    <i className="ti ti-send" style={{ fontSize: 14 }} />
                    <span className="hidden sm:inline">Create Ticket</span>
                    <span className="sm:hidden">Create</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
      <style>{`
        @keyframes backdropIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes modalIn { from { opacity: 0; transform: scale(0.92) translateY(12px); } to { opacity: 1; transform: scale(1) translateY(0); } }
      `}</style>
    </div>,
    document.body
  );
}