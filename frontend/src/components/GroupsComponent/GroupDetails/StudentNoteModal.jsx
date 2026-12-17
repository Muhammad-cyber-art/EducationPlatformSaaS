import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { StickyNote, X, Check, Loader2, Trash2 } from "lucide-react";

const StudentNoteModal = ({ student, lessonDate, onClose, onSave }) => {
    const [noteText, setNoteText] = useState(student?.lesson_note || "");
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === "Escape" && !isSaving) {
                onClose();
            }
        };
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [isSaving, onClose]);

    const handleSubmit = async (e) => {
        if (e) e.preventDefault();
        if (isSaving) return;
        setIsSaving(true);
        const ok = await onSave(student, noteText.trim());
        setIsSaving(false);
        if (ok) {
            onClose();
        }
    };

    const handleTextareaKeyDown = (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
            e.preventDefault();
            handleSubmit();
        }
    };

    if (!student || typeof document === "undefined") return null;

    return createPortal(
        <div
            className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-lux-fade"
            onClick={() => {
                if (!isSaving) onClose();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="student-note-modal-title"
                className="w-full max-w-md rounded-2xl bg-[var(--bg-panel)] border border-[var(--border-glass)] shadow-2xl overflow-hidden text-[var(--text-primary)]"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="px-5 py-4 border-b border-[var(--border-glass)] flex items-center justify-between gap-3 bg-[var(--bg-void)]/60">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-[var(--gold-dim)] border border-[var(--gold)]/30 text-[var(--gold)] flex items-center justify-center shrink-0">
                            <StickyNote size={17} />
                        </div>
                        <div className="min-w-0">
                            <h3
                                id="student-note-modal-title"
                                className="text-sm font-black tracking-tight text-[var(--text-primary)] truncate"
                            >
                                Dars izohi
                            </h3>
                            <p className="text-[11px] font-semibold text-[var(--text-muted)] truncate">
                                {student.full_name} {lessonDate ? `• ${lessonDate}` : `• ID:${student.id}`}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSaving}
                        aria-label="Yopish"
                        className="w-8 h-8 rounded-xl bg-[var(--bg-panel)] border border-[var(--border-glass)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--gold)]/40 flex items-center justify-center transition-all disabled:opacity-50"
                    >
                        <X size={16} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-5 space-y-4">
                    <div>
                        <label
                            htmlFor="student-note-textarea"
                            className="block text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2"
                        >
                            {lessonDate ? `${lessonDate} dars kuni uchun izoh` : "Izoh matni"}
                        </label>
                        <textarea
                            id="student-note-textarea"
                            rows={4}
                            autoFocus
                            value={noteText}
                            onChange={(e) => setNoteText(e.target.value)}
                            onKeyDown={handleTextareaKeyDown}
                            placeholder="Masalan: Uydagilari javob oldi, kasal bo'lib qoldi, 15 daqiqa kechikib keldi..."
                            className="w-full rounded-xl bg-[var(--bg-void)] border border-[var(--border-glass)] focus:border-[var(--gold)] focus:outline-none px-3.5 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/60 resize-y transition-colors leading-relaxed"
                        />
                        <div className="mt-1.5 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                            <span>Tez saqlash: Ctrl + Enter</span>
                            <span>{noteText.length} ta belgi</span>
                        </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                        {noteText ? (
                            <button
                                type="button"
                                onClick={() => setNoteText("")}
                                disabled={isSaving}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-red-500 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-all disabled:opacity-50"
                            >
                                <Trash2 size={14} />
                                <span>Tozalash</span>
                            </button>
                        ) : (
                            <span />
                        )}

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={isSaving}
                                className="px-4 py-2 rounded-xl text-xs font-bold bg-[var(--bg-void)] border border-[var(--border-glass)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--gold)]/40 transition-all disabled:opacity-50"
                            >
                                Bekor qilish
                            </button>
                            <button
                                type="submit"
                                disabled={isSaving}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black bg-[var(--gold)] text-white shadow-md shadow-[var(--gold-glow)] hover:brightness-110 active:scale-95 transition-all disabled:opacity-60"
                            >
                                {isSaving ? (
                                    <Loader2 size={14} className="animate-spin" />
                                ) : (
                                    <Check size={14} />
                                )}
                                <span>{isSaving ? "Saqlanmoqda..." : "Saqlash"}</span>
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>,
        document.body
    );
};

export default StudentNoteModal;
