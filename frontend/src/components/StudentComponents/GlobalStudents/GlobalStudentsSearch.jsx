import React from "react";
import { Search, Loader2, X } from "lucide-react";

const GlobalStudentsSearch = ({ searchTerm, setSearchTerm, loading }) => {
  return (
    <div className="mb-6 w-full">
      <div className="w-full flex items-center gap-2.5 px-4 py-2.5 sm:py-3 rounded-2xl bg-[var(--bg-panel)] border border-[var(--border-glass)] focus-within:border-[var(--gold)] shadow-lg transition-all">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Ism yoki telefon raqami bo'yicha qidirish..."
          className="flex-1 min-w-0 !p-0 !border-0 !bg-transparent !shadow-none text-sm font-bold text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-0"
        />

        <div className="flex items-center gap-2 shrink-0">
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              aria-label="Qidiruvni tozalash"
              className="w-8 h-8 !p-0 rounded-xl bg-[var(--bg-void)] border border-[var(--border-glass)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--gold)]/40 flex items-center justify-center transition-all"
            >
              <X size={15} className="shrink-0" />
            </button>
          )}
          <div className="w-8 h-8 rounded-xl bg-[var(--gold-dim)] border border-[var(--gold)]/25 flex items-center justify-center text-[var(--gold)] pointer-events-none shrink-0">
            {loading ? (
              <Loader2 size={16} className="animate-spin shrink-0" />
            ) : (
              <Search size={16} className="shrink-0" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default GlobalStudentsSearch;
