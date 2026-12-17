import React from "react";
import GoBackButton from "../../sendback";
import { Hash, Search, X } from "lucide-react";

const ArchiveHeader = ({ searchQuery = "", onSearchChange }) => {
    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-[var(--border-glass)]">
            <div className="flex items-center gap-2.5 min-w-0">
                <GoBackButton />
                <div className="min-w-0">
                    <h1 className="!text-base sm:!text-lg font-black text-[var(--text-primary)] tracking-tight leading-tight flex items-center gap-1.5">
                        <Hash size={14} className="text-[var(--gold)] shrink-0" />
                        <span>Arxiv</span>
                    </h1>
                    <p className="text-[11px] text-[var(--text-secondary)] font-medium truncate">
                        O&apos;chirilgan va tiklanadigan ma&apos;lumotlar
                    </p>
                </div>
            </div>

            {onSearchChange && (
                <div className="relative w-full sm:w-64 md:w-72 shrink-0">
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder="Arxivdan qidirish..."
                        className="w-full h-9 pl-3 pr-14 bg-[var(--bg-panel)] border border-[var(--border-glass)] focus:border-[var(--gold)] rounded-lg text-xs font-medium text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none transition-colors"
                    />
                    <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => onSearchChange("")}
                                className="!p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                                aria-label="Tozalash"
                            >
                                <X size={13} />
                            </button>
                        )}
                        <Search size={14} className="text-[var(--text-muted)] pointer-events-none" />
                    </div>
                </div>
            )}
        </div>
    );
};

export default ArchiveHeader;
