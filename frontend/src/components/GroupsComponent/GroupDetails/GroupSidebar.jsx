import React from "react";
import { useNavigate } from "react-router-dom";
import {
    UserCheck,
    Trash2,
    Target,
    MessageSquare,
    DownloadCloud,
    FolderKanban,
    ChevronRight,
    ChevronUp,
    ChevronDown,
    PanelLeftClose,
    PanelLeftOpen,
    Clock,
} from "lucide-react";

const GroupSidebar = ({
    groupinfo,
    primaryColor,
    botStats,
    canSeeHomework,
    isAdmin,
    isSuperAdmin,
    isMentor,
    handleRemoveMentor,
    handleDownloadMonthlyReport,
    isCollapsed = false,
    onToggleCollapse,
}) => {
    const navigate = useNavigate();

    const mentorFullName =
        `${groupinfo?.mentor?.first_name || ""} ${groupinfo?.mentor?.last_name || ""}`.trim() ||
        "Biriktirilmagan";
    const scheduleTime = groupinfo?.dars_vaqti || "---";
    const scheduleDays =
        groupinfo?.days_display_full ||
        groupinfo?.days_display ||
        groupinfo?.dars_kunlari ||
        (groupinfo?.days === "even"
            ? "Juft kunlar"
            : groupinfo?.days === "everyday"
            ? "Har kuni"
            : "Toq kunlar");
    const formattedPrice = `${Number(groupinfo?.monthly_price || 0).toLocaleString()} UZS`;

    const sidebarCards = (
        <div className="space-y-4">
            {/* PRIMARY MENTOR */}
            <div className="lux-card-static group">
                <div className="flex items-center gap-3 mb-3">
                    <div
                        className="w-8 h-8 rounded-xl flex items-center justify-center bg-[var(--bg-void)] border border-[var(--border-glass)] text-[var(--gold)]"
                        style={{ color: primaryColor }}
                    >
                        <UserCheck size={16} />
                    </div>
                    <div>
                        <p className="text-[9px] font-bold text-[var(--text-muted)] uppercase tracking-widest leading-none">
                            Mentor
                        </p>
                    </div>
                </div>

                <p className="text-sm font-bold text-[var(--text-primary)] capitalize tracking-tight transition-colors">
                    {mentorFullName}
                </p>

                {groupinfo?.additional_mentors?.length > 0 && (
                    <div className="space-y-3 pt-4 mt-4 border-t border-[var(--border-glass)]">
                        <p className="text-[9px] font-black text-[var(--text-muted)] uppercase tracking-[0.2em]">
                            Yordamchi o&apos;qituvchilar
                        </p>
                        <div className="flex flex-wrap gap-2.5">
                            {groupinfo.additional_mentors.map((am) => (
                                <div key={am.id} className="relative group/delegate">
                                    <div className="px-3 py-1.5 rounded-xl bg-[var(--bg-void)] border border-[var(--border-glass)] text-[10px] font-bold text-[var(--text-secondary)] capitalize tracking-wider flex items-center gap-2 hover:border-[var(--gold)]/40 transition-all cursor-default">
                                        <div className="w-1.5 h-1.5 rounded-full bg-[var(--gold)]/60" />
                                        {am.mentor_name}
                                    </div>

                                    <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-[var(--bg-panel)] border border-[var(--border-glass)] rounded-xl py-1.5 px-2 shadow-2xl opacity-0 invisible group-hover/delegate:opacity-100 group-hover/delegate:visible group-hover/delegate:-top-14 transition-all duration-300 z-50 flex items-center gap-2 min-w-[100px] whitespace-nowrap">
                                        <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-[var(--bg-panel)] border-b border-r border-[var(--border-glass)] rotate-45" />
                                        <span className="text-[9px] font-black text-[var(--text-muted)] tracking-tighter px-1">
                                            Olib tashlash?
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => handleRemoveMentor(am.mentor)}
                                            className="p-2 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all shadow-lg"
                                            title="Olib tashlash"
                                        >
                                            <Trash2 size={12} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* SCHEDULE PROTOCOL */}
            <div className="lux-card-static !p-4 border-[var(--border-glass)]">
                <div className="flex items-center gap-3 mb-4">
                    <div className="w-8 h-8 rounded-lg bg-[var(--bg-void)] border border-[var(--border-glass)] flex items-center justify-center text-[var(--gold)]">
                        <Target size={16} />
                    </div>
                    <p className="text-[10px] font-black text-[var(--text-primary)] uppercase tracking-widest">
                        Jadval
                    </p>
                </div>

                <div className="space-y-3.5">
                    <div className="flex justify-between items-center gap-2">
                        <p className="text-[9px] font-bold text-[var(--text-muted)] uppercase tracking-widest">
                            Vaqt
                        </p>
                        <p className="text-xs font-bold text-[var(--text-primary)]">{scheduleTime}</p>
                    </div>
                    <div className="flex justify-between items-center gap-2">
                        <p className="text-[9px] font-bold text-[var(--text-muted)] uppercase tracking-widest shrink-0">
                            Kunlar
                        </p>
                        <p
                            className="text-xs font-bold text-[var(--gold)] text-right truncate"
                            title={scheduleDays}
                        >
                            {scheduleDays}
                        </p>
                    </div>
                    <div className="flex justify-between items-center gap-2">
                        <p className="text-[9px] font-bold text-[var(--text-muted)] uppercase tracking-widest">
                            Narx
                        </p>
                        <p className="text-xs font-bold text-[var(--gold)]">{formattedPrice}</p>
                    </div>
                </div>
            </div>

            {/* BOT STATISTICS */}
            <div className="lux-card-static !p-4 border-[var(--gold)]/20 shadow-[0_0_20px_rgba(184,134,11,0.05)]">
                <div className="flex items-center gap-3 mb-4">
                    <div className="w-8 h-8 rounded-lg bg-[var(--gold-dim)] border border-[var(--gold)]/20 flex items-center justify-center text-[var(--gold)]">
                        <MessageSquare size={14} />
                    </div>
                    <p className="text-[10px] font-black text-[var(--text-primary)] uppercase tracking-widest">
                        Bot Stats
                    </p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <div className="p-2.5 rounded-lg bg-[var(--bg-void)] border border-[var(--border-glass)]">
                        <p className="text-[9px] font-bold text-[var(--text-muted)] mb-1">O&apos;quvchi</p>
                        <p className="text-sm font-bold text-[var(--text-primary)]">
                            {botStats?.students_bot_count || 0}
                        </p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[var(--bg-void)] border border-[var(--border-glass)]">
                        <p className="text-[9px] font-bold text-[var(--text-muted)] mb-1">Ota-ona</p>
                        <p className="text-sm font-bold text-[var(--text-primary)]">
                            {botStats?.parents_bot_count || 0}
                        </p>
                    </div>
                </div>
            </div>

            <div className="space-y-2.5">
                {canSeeHomework && (
                    <button
                        type="button"
                        onClick={() => navigate("assignments")}
                        className="w-full relative group overflow-hidden p-3.5 rounded-2xl bg-[var(--bg-panel)] border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[var(--text-primary)] hover:shadow-[0_0_25px_rgba(184,134,11,0.18)] transition-all duration-300 flex items-center justify-between"
                        title="Topshiriqlar bo'limi: Uy vazifalar, Mock testlar va Tarix"
                    >
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-[var(--gold)] text-white flex items-center justify-center shadow-md shadow-[var(--gold-glow)] group-hover:scale-105 transition-transform duration-300 shrink-0">
                                <FolderKanban size={20} />
                            </div>
                            <div className="text-left">
                                <span className="text-xs font-black tracking-tight text-[var(--text-primary)] group-hover:text-[var(--gold)] transition-colors block">
                                    Topshiriqlar
                                </span>
                                <span className="text-[10px] font-bold text-[var(--text-muted)] tracking-wider block mt-0.5">
                                    Vazifa • Mock • Tarix
                                </span>
                            </div>
                        </div>
                        <ChevronRight
                            size={18}
                            className="text-[var(--gold)] group-hover:translate-x-1 transition-transform shrink-0"
                        />
                    </button>
                )}
                {(isAdmin || isSuperAdmin || isMentor) && (
                    <button
                        type="button"
                        onClick={handleDownloadMonthlyReport}
                        className="w-full flex items-center justify-center gap-2 p-3 rounded-xl border border-sky-500/30 bg-sky-500/10 text-sky-500 hover:bg-sky-500 hover:text-white transition-all"
                        title="Oylik hisobotni ko'rish / yuklab olish"
                    >
                        <DownloadCloud size={16} />
                        <span className="text-[10px] font-black uppercase tracking-widest text-center">
                            Oylik hisobot
                        </span>
                    </button>
                )}
            </div>
        </div>
    );

    return (
        <aside
            className={`w-full shrink-0 min-w-0 transition-all duration-300 ease-out ${
                isCollapsed ? "xl:w-[68px]" : "xl:w-[272px] 2xl:w-[296px]"
            }`}
        >
            {/* Mobile & Tablet (< xl): collapses upward cleanly */}
            <div className="xl:hidden">
                <div className="rounded-2xl bg-[var(--bg-panel)] border border-[var(--border-glass)] px-3.5 py-2.5 flex items-center justify-between gap-2 shadow-sm">
                    <button
                        type="button"
                        onClick={onToggleCollapse}
                        aria-expanded={!isCollapsed}
                        className="flex items-center gap-2.5 min-w-0 text-left flex-1 py-0.5"
                    >
                        <div
                            className="w-8 h-8 rounded-xl bg-[var(--bg-void)] border border-[var(--border-glass)] flex items-center justify-center shrink-0"
                            style={{ color: primaryColor }}
                        >
                            <UserCheck size={15} />
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-black text-[var(--text-primary)] uppercase tracking-wider truncate">
                                Guruh ma&apos;lumotlari
                            </p>
                            {isCollapsed && (
                                <p className="text-[11px] font-medium text-[var(--text-muted)] truncate">
                                    {mentorFullName} • {scheduleTime} • {formattedPrice}
                                </p>
                            )}
                        </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                        {isCollapsed && canSeeHomework && (
                            <button
                                type="button"
                                onClick={() => navigate("assignments")}
                                className="w-8 h-8 rounded-xl bg-[var(--gold-dim)] border border-[var(--gold)]/30 text-[var(--gold)] flex items-center justify-center hover:bg-[var(--gold)] hover:text-white transition-all"
                                title="Topshiriqlar"
                            >
                                <FolderKanban size={15} />
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={onToggleCollapse}
                            aria-expanded={!isCollapsed}
                            aria-label={isCollapsed ? "Guruh ma'lumotlarini ochish" : "Guruh ma'lumotlarini yopish"}
                            title={isCollapsed ? "Kengaytirish" : "Yuqoriga yig'ish"}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[var(--bg-void)] border border-[var(--border-glass)] text-[var(--text-secondary)] hover:text-[var(--gold)] hover:border-[var(--gold)]/40 transition-all text-[10px] font-bold uppercase tracking-wider"
                        >
                            <span>{isCollapsed ? "Ochish" : "Yig'ish"}</span>
                            {isCollapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                        </button>
                    </div>
                </div>

                <div
                    className={`grid transition-[grid-template-rows,opacity,margin] duration-300 ease-out ${
                        isCollapsed
                            ? "grid-rows-[0fr] opacity-0 mt-0 pointer-events-none"
                            : "grid-rows-[1fr] opacity-100 mt-3"
                    }`}
                >
                    <div className="overflow-hidden min-h-0">{sidebarCards}</div>
                </div>
            </div>

            {/* Desktop (xl+): collapses sideways into a slim icon rail */}
            <div className="hidden xl:block">
                {isCollapsed ? (
                    <div className="flex flex-col items-center gap-2.5 p-2.5 rounded-2xl bg-[var(--bg-panel)] border border-[var(--border-glass)] shadow-sm">
                        <button
                            type="button"
                            onClick={onToggleCollapse}
                            aria-expanded={false}
                            aria-label="Guruh ma'lumotlarini kengaytirish"
                            title="Guruh ma'lumotlarini kengaytirish"
                            className="w-11 h-11 rounded-xl bg-[var(--bg-void)] border border-[var(--border-glass)] hover:border-[var(--gold)] text-[var(--gold)] hover:bg-[var(--gold-dim)] flex items-center justify-center transition-all"
                        >
                            <PanelLeftOpen size={18} />
                        </button>

                        <div className="w-8 h-px bg-[var(--border-glass)]" />

                        <button
                            type="button"
                            onClick={onToggleCollapse}
                            title={`Mentor: ${mentorFullName}`}
                            className="w-11 h-11 rounded-xl bg-[var(--bg-void)] border border-[var(--border-glass)] hover:border-[var(--gold)]/40 flex items-center justify-center transition-all"
                            style={{ color: primaryColor }}
                        >
                            <UserCheck size={17} />
                        </button>

                        <button
                            type="button"
                            onClick={onToggleCollapse}
                            title={`Jadval: ${scheduleTime} (${scheduleDays}) • ${formattedPrice}`}
                            className="w-11 h-11 rounded-xl bg-[var(--bg-void)] border border-[var(--border-glass)] hover:border-[var(--gold)]/40 text-[var(--gold)] flex items-center justify-center transition-all"
                        >
                            <Clock size={17} />
                        </button>

                        <button
                            type="button"
                            onClick={onToggleCollapse}
                            title={`Bot: O'quvchi ${botStats?.students_bot_count || 0}, Ota-ona ${botStats?.parents_bot_count || 0}`}
                            className="relative w-11 h-11 rounded-xl bg-[var(--gold-dim)] border border-[var(--gold)]/25 hover:border-[var(--gold)] text-[var(--gold)] flex items-center justify-center transition-all"
                        >
                            <MessageSquare size={16} />
                            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--bg-panel)] border border-[var(--border-glass)] text-[9px] font-black text-[var(--text-primary)] flex items-center justify-center">
                                {botStats?.students_bot_count || 0}
                            </span>
                        </button>

                        {canSeeHomework && (
                            <button
                                type="button"
                                onClick={() => navigate("assignments")}
                                title="Topshiriqlar: Vazifa • Mock • Tarix"
                                className="w-11 h-11 rounded-xl bg-[var(--gold)] text-white flex items-center justify-center shadow-md shadow-[var(--gold-glow)] hover:scale-105 transition-all"
                            >
                                <FolderKanban size={18} />
                            </button>
                        )}

                        {(isAdmin || isSuperAdmin || isMentor) && (
                            <button
                                type="button"
                                onClick={handleDownloadMonthlyReport}
                                title="Oylik hisobotni yuklab olish"
                                className="w-11 h-11 rounded-xl border border-sky-500/30 bg-sky-500/10 text-sky-500 hover:bg-sky-500 hover:text-white flex items-center justify-center transition-all"
                            >
                                <DownloadCloud size={17} />
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="space-y-3.5">
                        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-[var(--bg-panel)] border border-[var(--border-glass)]">
                            <span className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-widest">
                                Guruh ma&apos;lumotlari
                            </span>
                            <button
                                type="button"
                                onClick={onToggleCollapse}
                                aria-expanded={true}
                                aria-label="Yon panelni qisqartirish"
                                title="Panelni qisqartirish"
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-void)] border border-[var(--border-glass)] text-[var(--text-secondary)] hover:text-[var(--gold)] hover:border-[var(--gold)]/40 transition-all text-[10px] font-bold"
                            >
                                <PanelLeftClose size={14} />
                                <span>Yig&apos;ish</span>
                            </button>
                        </div>
                        {sidebarCards}
                    </div>
                )}
            </div>
        </aside>
    );
};

export default GroupSidebar;
