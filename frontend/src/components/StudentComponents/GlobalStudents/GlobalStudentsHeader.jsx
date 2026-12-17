import React from "react";
import { Clock, UserPlus } from "lucide-react";

const GlobalStudentsHeader = ({ navigate, user_info, branchId, isExtraBranch, canCreateStudent }) => {
  return (
    <div className="mb-4 sm:mb-6 flex items-center justify-end w-full">
      <div className="grid grid-cols-2 sm:flex items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
        <button
          type="button"
          className="lux-btn flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[var(--bg-panel)] border border-[var(--border-glass)] text-[var(--text-primary)] hover:border-[var(--gold)]/40 transition-all"
          onClick={() =>
            navigate(
              user_info?.role === "super_admin"
                ? `/super_admin/branch/${branchId}/waiting-hall`
                : "/admin/waiting-hall"
            )
          }
        >
          <Clock size={16} className="shrink-0" />
          <span className="text-[11px] font-black tracking-wide">Kutishlar Zali</span>
        </button>

        {!isExtraBranch && canCreateStudent && (
          <button
            type="button"
            className="lux-btn lux-btn-primary flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-3 rounded-xl transition-all"
            onClick={() => navigate("add_to_global")}
          >
            <UserPlus size={16} className="shrink-0" />
            <span className="text-[11px] font-black tracking-wide">Yangi O&apos;quvchi</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default GlobalStudentsHeader;
