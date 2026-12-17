import React from "react";

const ArchiveTabs = ({ tabs, activeTab, setActiveTab }) => {
    return (
        <div
            className="grid grid-cols-3 gap-1.5 sm:flex sm:items-center sm:gap-2 pb-1"
            style={{ "--btn-radius": "8px" }}
        >
            {tabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                    <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 h-9 !px-2 sm:!px-3.5 !py-0 rounded-lg text-[11px] sm:text-xs font-semibold transition-all border min-w-0
                            ${isActive
                                ? "bg-[var(--gold)] text-white border-transparent shadow-[0_2px_12px_rgba(184,134,11,0.25)] font-bold"
                                : "bg-[var(--bg-panel)]/60 text-[var(--text-secondary)] border-[var(--border-glass)] hover:border-[var(--gold)]/40 hover:text-[var(--text-primary)]"}`}
                    >
                        <tab.icon size={13} className="shrink-0 hidden xs:block sm:block" />
                        <span className="truncate">{tab.label}</span>
                        <span
                            className={`min-w-[18px] h-[18px] px-1 rounded flex items-center justify-center text-[10px] font-bold shrink-0 ${
                                isActive ? "bg-white/20 text-white" : "bg-[var(--gold-dim)] text-[var(--gold)]"
                            }`}
                        >
                            {tab.count}
                        </span>
                    </button>
                );
            })}
        </div>
    );
};

export default ArchiveTabs;
