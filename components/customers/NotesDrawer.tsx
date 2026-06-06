"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";

// ── Types ─────────────────────────────────────────────────────────────────────

type NotesView = "write" | "saved";

export interface SavedNote {
  id: string; text: string; createdAt: string; author: string;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const QUICK_CHIPS = [
  "Follow up needed", "High priority", "Awaiting reply",
  "VIP — handle with care", "Escalate if unresolved",
];

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatNoteDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) +
    " · " + d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

// ── Delete Note Confirm Modal ─────────────────────────────────────────────────

function DeleteNoteModal({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [onCancel]);
  return createPortal(
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 px-4" onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 w-full max-w-sm p-7 shadow-2xl" style={{ animation: "scaleIn 0.18s ease both" }}>
        <div className="w-12 h-12 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center mb-5">
          <i className="ti ti-trash text-red-500" style={{ fontSize: 22 }} />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Delete note?</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-7">This note will be permanently removed and cannot be recovered.</p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-3 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
          <button onClick={onConfirm} className="flex-1 py-3 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-medium transition-colors">Delete</button>
        </div>
      </div>
      <style>{`@keyframes scaleIn { from { opacity:0; transform:scale(0.95); } to { opacity:1; transform:scale(1); } }`}</style>
    </div>,
    document.body
  );
}

// ── Notes Drawer ──────────────────────────────────────────────────────────────

export function NotesDrawer({ open, customerName, notes, onClose, onSave, onDelete }: {
  open: boolean; customerName: string; notes: SavedNote[];
  onClose: () => void; onSave: (text: string) => void; onDelete: (id: string) => void;
}) {
  const [view,           setView]           = useState<NotesView>("write");
  const [noteText,       setNoteText]       = useState("");
  const [deletingNoteId, setDeletingNoteId] = useState<string | null>(null);
  const [expandedIds,    setExpandedIds]    = useState<Set<string>>(new Set());
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const maxChars    = 1000;
  const charCount   = noteText.length;
  const isNearLimit = charCount >= maxChars * 0.85;
  const isAtLimit   = charCount >= maxChars;
  const PREVIEW_LEN = 200;

  useEffect(() => {
    if (open && view === "write") { const t = setTimeout(() => textareaRef.current?.focus(), 300); return () => clearTimeout(t); }
  }, [open, view]);

  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; return () => { document.body.style.overflow = ""; }; }, [open]);

  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [open, onClose]);

  function handleSave() {
    const trimmed = noteText.trim();
    if (!trimmed) return;
    onSave(trimmed);
    setNoteText("");
    setView("saved");
  }

  function toggleExpand(id: string) {
    setExpandedIds((prev) => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next; });
  }

  return createPortal(
    <>
      <div aria-hidden="true" onClick={onClose}
        style={{ position: "fixed", inset: 0, zIndex: 9990, background: "rgba(0,0,0,0.38)", opacity: open ? 1 : 0, pointerEvents: open ? "auto" : "none", transition: "opacity 0.25s ease" }} />

      <div role="dialog" aria-modal="true" aria-label="Customer notes"
        style={{ position: "fixed", top: 0, right: 0, bottom: 0, zIndex: 9991, width: "min(460px, 95vw)", transform: open ? "translateX(0)" : "translateX(100%)", transition: "transform 0.28s cubic-bezier(0.4,0,0.2,1)", display: "flex", flexDirection: "column" }}
        className="bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-gray-700 shadow-2xl">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center flex-shrink-0">
              <i className="ti ti-notes text-amber-500" style={{ fontSize: 17 }} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-gray-900 dark:text-white leading-none">Notes</p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 truncate">{customerName}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex-shrink-0" aria-label="Close notes">
            <i className="ti ti-x" style={{ fontSize: 15 }} />
          </button>
        </div>

        {/* Tab switcher */}
        <div className="flex items-center gap-1 px-5 py-3 border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
          {(["write", "saved"] as NotesView[]).map((v) => (
            <button key={v} onClick={() => setView(v)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors ${view === v ? "bg-gray-900 dark:bg-white text-white dark:text-gray-900" : "text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"}`}>
              <i className={`ti ${v === "write" ? "ti-pencil" : "ti-bookmarks"}`} style={{ fontSize: 13 }} />
              {v === "write" ? "Write" : "Saved"}
              {v === "saved" && notes.length > 0 && (
                <span className={`inline-flex items-center justify-center w-4 h-4 rounded-full text-[9px] font-bold ${view === "saved" ? "bg-white/20 text-white dark:bg-gray-900/20 dark:text-gray-900" : "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400"}`}>
                  {notes.length > 9 ? "9+" : notes.length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Write view */}
        {view === "write" && (
          <>
            <div className="flex-1 flex flex-col gap-3 p-5 overflow-y-auto">
              <div className="flex items-start gap-2.5 px-3.5 py-2.5 bg-blue-50 dark:bg-blue-900/15 border border-blue-100 dark:border-blue-800/50 rounded-xl">
                <i className="ti ti-lock text-blue-400 dark:text-blue-500 flex-shrink-0 mt-px" style={{ fontSize: 13 }} />
                <p className="text-xs text-blue-600 dark:text-blue-400 leading-relaxed">Notes are private and only visible to your team.</p>
              </div>
              <div className="flex flex-col flex-1">
                <textarea ref={textareaRef} value={noteText} onChange={(e) => setNoteText(e.target.value.slice(0, maxChars))}
                  placeholder={`Write a note about ${customerName.split(" ")[0]}…`} maxLength={maxChars}
                  className={`w-full flex-1 min-h-[220px] resize-none text-sm text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-800/60 border rounded-xl px-4 py-3 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 transition leading-relaxed ${isAtLimit ? "border-orange-300 dark:border-orange-700 focus:ring-orange-400/30 focus:border-orange-400" : "border-gray-200 dark:border-gray-700 focus:ring-brand-500/30 focus:border-brand-500"}`} />
                <div className="flex items-center justify-end mt-1.5">
                  <span className={`text-xs tabular-nums ${isAtLimit ? "text-orange-500 font-semibold" : isNearLimit ? "text-amber-500" : "text-gray-400 dark:text-gray-500"}`}>{charCount}/{maxChars}</span>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <p className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-widest">Quick insert</p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_CHIPS.map((chip) => (
                    <button key={chip} onClick={() => { const sep = noteText && !noteText.endsWith("\n") ? "\n" : ""; setNoteText((noteText + sep + chip).slice(0, maxChars)); textareaRef.current?.focus(); }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
                      <i className="ti ti-plus" style={{ fontSize: 10 }} />{chip}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-t border-gray-100 dark:border-gray-800 flex-shrink-0 bg-gray-50/60 dark:bg-gray-800/30">
              <button onClick={() => { setNoteText(""); textareaRef.current?.focus(); }} disabled={!noteText}
                className="px-4 py-2.5 text-sm font-medium rounded-xl border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">Clear</button>
              <div className="flex items-center gap-2">
                <button onClick={onClose} className="px-4 py-2.5 text-sm font-medium rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">Discard</button>
                <button onClick={handleSave} disabled={!noteText.trim()} className="px-5 py-2.5 text-sm font-semibold rounded-xl bg-brand-600 hover:bg-brand-700 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-2">
                  <i className="ti ti-device-floppy" style={{ fontSize: 14 }} />Save note
                </button>
              </div>
            </div>
          </>
        )}

        {/* Saved view */}
        {view === "saved" && (
          <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest">{notes.length} {notes.length === 1 ? "note" : "notes"}</p>
              <button onClick={() => setView("write")} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-brand-600 hover:bg-brand-700 text-white transition-colors">
                <i className="ti ti-plus" style={{ fontSize: 11 }} />New note
              </button>
            </div>
            {notes.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-4 flex-1 min-h-[280px]">
                <div className="w-14 h-14 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                  <i className="ti ti-notes text-gray-400 dark:text-gray-500" style={{ fontSize: 24 }} />
                </div>
                <div className="text-center">
                  <p className="text-sm font-semibold text-gray-600 dark:text-gray-300">No notes yet</p>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Switch to Write to add your first note.</p>
                </div>
                <button onClick={() => setView("write")} className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl bg-brand-600 hover:bg-brand-700 text-white transition-colors">
                  <i className="ti ti-pencil" style={{ fontSize: 14 }} />Write a note
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {notes.map((note) => {
                  const isLong     = note.text.length > PREVIEW_LEN;
                  const isExpanded = expandedIds.has(note.id);
                  const display    = isLong && !isExpanded ? note.text.slice(0, PREVIEW_LEN) + "…" : note.text;
                  return (
                    <div key={note.id} className="bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3.5 group" style={{ animation: "noteIn 0.2s ease both" }}>
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-5 h-5 rounded-full bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center flex-shrink-0">
                            <i className="ti ti-pencil text-amber-600 dark:text-amber-400" style={{ fontSize: 10 }} />
                          </div>
                          <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 truncate">{note.author}</span>
                          <span className="text-[11px] text-gray-400 dark:text-gray-500 whitespace-nowrap truncate">{formatNoteDate(note.createdAt)}</span>
                        </div>
                        <button onClick={() => setDeletingNoteId(note.id)}
                          className="w-6 h-6 flex items-center justify-center rounded-md text-gray-300 dark:text-gray-600 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors opacity-0 group-hover:opacity-100 flex-shrink-0" title="Delete note">
                          <i className="ti ti-trash" style={{ fontSize: 12 }} />
                        </button>
                      </div>
                      <div className="border-t border-gray-200 dark:border-gray-700 mb-2.5" />
                      <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap break-words">{display}</p>
                      {isLong && (
                        <button onClick={() => toggleExpand(note.id)} className="mt-2 text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline">
                          {isExpanded ? "Show less ↑" : "Show more ↓"}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {deletingNoteId && (
        <DeleteNoteModal onConfirm={() => { onDelete(deletingNoteId); setDeletingNoteId(null); }} onCancel={() => setDeletingNoteId(null)} />
      )}
      <style>{`@keyframes noteIn { from { opacity:0; transform:translateY(6px); } to { opacity:1; transform:translateY(0); } }`}</style>
    </>,
    document.body
  );
}