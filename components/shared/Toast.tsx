"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";

type ToastType = "success" | "error";

export function Toast({ type, message, onDismiss }: { type: ToastType; message: string; onDismiss: () => void }) {
  useEffect(() => { const t = setTimeout(onDismiss, 3500); return () => clearTimeout(t); }, [onDismiss]);
  const ok = type === "success";
  return createPortal(
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] flex items-center gap-3 px-4 py-3 rounded-2xl shadow-2xl text-sm font-medium"
      style={{ animation: "toastIn 0.25s ease both", minWidth: 260, background: ok ? "#111827" : "#7f1d1d", color: "#fff" }}>
      <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: ok ? "#22c55e" : "#ef4444" }}>
        <i className={`ti ${ok ? "ti-check" : "ti-alert-circle"} text-white`} style={{ fontSize: 14 }} />
      </div>
      <span>{message}</span>
      <button onClick={onDismiss} className="ml-auto text-white/60 hover:text-white transition-colors">
        <i className="ti ti-x" style={{ fontSize: 14 }} />
      </button>
      <style>{`@keyframes toastIn { from { opacity:0; transform:translate(-50%,12px); } to { opacity:1; transform:translate(-50%,0); } }`}</style>
    </div>,
    document.body
  );
}