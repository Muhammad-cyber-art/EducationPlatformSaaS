import React from "react";
import { Phone, ChevronRight } from "lucide-react";

const getInitials = (name) => {
    if (!name) return "?";
    return name
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();
};

const getStatusInfo = (status) => {
    switch (status) {
        case "low_income":
            return { label: "Kam Ta'minlangan", color: "var(--gold)" };
        case "discount":
            return { label: "Imtiyozli", color: "var(--gold)" };
        case "negotiated":
            return { label: "Kelishilgan", color: "var(--gold)" };
        case "teacher_negotiated":
            return { label: "O'qit. kelishgan", color: "var(--gold)" };
        default:
            return { label: "Faol", color: "#10b981" };
    }
};

const GlobalStudentCard = ({ student, onClick }) => {
    const statusInfo = getStatusInfo(student.status);

    return (
        <div
            className="lux-card !rounded-[6px] !px-2.5 !py-2 group relative cursor-pointer transition-all hover:border-[var(--gold)]/50 active:scale-[0.99]"
            onClick={onClick}
            style={{ borderRadius: "6px" }}
        >
            <div className="flex items-center gap-2.5 min-w-0">
                {/* Compact Avatar */}
                <div className="w-9 h-9 rounded-md bg-[var(--bg-void)] border border-[var(--border-highlight)] flex items-center justify-center text-xs font-extrabold text-[var(--gold)] shrink-0 overflow-hidden">
                    {student.image ? (
                        <img
                            src={student.image}
                            alt={student.full_name}
                            className="w-full h-full object-cover"
                        />
                    ) : (
                        getInitials(student.full_name)
                    )}
                </div>

                {/* Main Info */}
                <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 min-w-0">
                        <h3 className="text-[13px] font-bold text-[var(--text-primary)] truncate leading-tight">
                            {student.full_name}
                        </h3>
                        <span className="px-1.5 py-0.5 rounded bg-[var(--gold-dim)] text-[var(--gold)] text-[9px] font-black tracking-wide shrink-0">
                            #{student.id}
                        </span>
                    </div>

                    <div className="mt-1 flex items-center flex-wrap gap-x-2.5 gap-y-0.5 min-w-0">
                        {student.phone && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold font-mono text-[var(--text-secondary)] shrink-0">
                                <Phone size={10} className="text-[var(--gold)] opacity-80 shrink-0" />
                                <span>{student.phone}</span>
                            </span>
                        )}

                        <span className="text-[10px] font-bold text-[var(--gold)] truncate max-w-[140px]">
                            {student.group?.name || "Yakkaxon"}
                        </span>

                        <span
                            className="inline-flex items-center gap-1 text-[10px] font-bold shrink-0"
                            style={{ color: statusInfo.color }}
                        >
                            <span
                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                style={{ backgroundColor: statusInfo.color }}
                            />
                            {statusInfo.label}
                        </span>
                    </div>
                </div>

                <ChevronRight
                    size={15}
                    className="text-[var(--text-muted)] group-hover:text-[var(--gold)] group-hover:translate-x-0.5 transition-all shrink-0"
                />
            </div>
        </div>
    );
};

export default GlobalStudentCard;
