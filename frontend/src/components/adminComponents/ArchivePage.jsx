import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { useSelector } from "react-redux";
import { User, Users, Layers, RotateCcw, Trash2, X } from "lucide-react";
import { useCurrentBranch } from "../Authorized/useBranchId";
import { get_user_info } from "../Authorized/getRole";

// Hooks
import { useArchive } from "./Archive/useArchive";

// Components
import ArchiveHeader from "./Archive/ArchiveHeader";
import ArchiveTabs from "./Archive/ArchiveTabs";
import ArchiveTable from "./Archive/ArchiveTable";

export default function ArchivePage() {
  const [activeTab, setActiveTab] = useState("students");
  const user_info = get_user_info();
  const { currentBranchId } = useCurrentBranch();
  const outletContext = useOutletContext() || {};
  const { branchId: superAdminBranchId } = outletContext;

  const activeBranchId = user_info?.role === "super_admin"
    ? superAdminBranchId
    : currentBranchId;

  const globalSearch = useSelector((state) => state.mentor?.searchQuery || "");
  const [localSearch, setLocalSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const effectiveSearch = (localSearch || globalSearch || "").trim();

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(effectiveSearch), 350);
    return () => clearTimeout(timer);
  }, [effectiveSearch]);

  const {
    studentsQuery,
    staffQuery,
    groupsQuery,
    lidsQuery,
    restoreMutation,
    deleteMutation,
    bulkRestoreMutation,
    bulkDeleteMutation
  } = useArchive(debouncedSearch, activeBranchId);

  const [markedItems, setMarkedItems] = useState({});

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setMarkedItems({});
  };

  const onToggleMark = (id) => {
    setMarkedItems(prev => {
      const next = { ...prev };
      if (next[id]) delete next[id];
      else next[id] = true;
      return next;
    });
  };

  const markedCount = Object.keys(markedItems).length;

  const onRestore = (id) => restoreMutation.mutate({ type: activeTab, id });
  const onDelete = (id) => {
    if (window.confirm("DIQQAT: Ushbu yozuvni butunlay o'chirib tashlaysizmi?")) {
      deleteMutation.mutate({ type: activeTab, id });
    }
  };

  const onBulkAction = async (actionType) => {
    if (!markedCount) return;
    const isDelete = actionType === 'delete';
    const msg = isDelete
      ? `${markedCount} ta ma'lumotni arxivdan BUTUNLAY o'chirib tashlamoqchimisiz?`
      : `${markedCount} ta ma'lumotni qayta tiklamoqchimisiz?`;

    if (window.confirm(msg)) {
      const ids = Object.keys(markedItems).map(id => Number(id));
      if (isDelete) {
        await bulkDeleteMutation.mutateAsync({ type: activeTab, ids });
      } else {
        await bulkRestoreMutation.mutateAsync({ type: activeTab, ids });
      }
      setMarkedItems({});
    }
  };

  const tabs = [
    { id: "students", label: "O'quvchilar", icon: User, count: studentsQuery.data?.length || 0 },
    // { id: "lids", label: "Lidlar (Kutish zali)", icon: Users, count: lidsQuery.data?.length || 0 },
    { id: "staff", label: "Xodimlar", icon: Users, count: staffQuery.data?.length || 0 },
    { id: "groups", label: "Guruhlar", icon: Layers, count: groupsQuery.data?.length || 0 },
  ];

  const currentQuery = activeTab === "students"
    ? studentsQuery
    : activeTab === "lids"
      ? lidsQuery
      : activeTab === "staff"
        ? staffQuery
        : groupsQuery;

  return (
    <div className="animate-lux-fade px-2.5 sm:px-6 pt-3 pb-24 md:pb-12 space-y-3 relative">
      {/* Atmosphere Background */}
      <div className="fixed inset-0 pointer-events-none -z-10">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-radial-gradient opacity-[0.03]"></div>
        <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-[var(--gold)]/5 rounded-full blur-[120px]"></div>
      </div>

      {/* BULK ACTION BAR - Floating Premium UI */}
      {markedCount > 0 && (
        <div className="fixed bottom-20 md:bottom-8 left-1/2 -translate-x-1/2 z-[1000] animate-in fade-in zoom-in slide-in-from-bottom-10 duration-300 w-[calc(100vw-20px)] max-w-[780px] sm:w-auto">
          <div className="bg-[var(--bg-panel)]/95 backdrop-blur-md border-2 border-[var(--gold)] rounded-xl p-2 sm:p-3 shadow-[0_20px_50px_var(--shadow-color)] flex flex-col sm:flex-row items-center gap-2 sm:gap-4">

            {/* Left Info Section */}
            <div className="flex items-center justify-between w-full sm:w-auto gap-3 px-2 py-1 sm:border-r sm:border-[var(--border-glass)] sm:pr-5">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-[var(--gold)] flex items-center justify-center text-white font-black text-sm sm:text-base shadow-[0_0_12px_rgba(184,134,11,0.3)]">
                  {markedCount}
                </div>
                <div className="text-left">
                  <p className="text-[9px] font-black text-[var(--gold)] uppercase tracking-widest leading-none mb-0.5">Tanlangan</p>
                  <p className="text-xs font-bold text-[var(--text-primary)] whitespace-nowrap">Arxiv ma&apos;lumotlari</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMarkedItems({})}
                className="sm:hidden w-8 h-8 !p-0 rounded-lg bg-[var(--bg-void)] text-[var(--text-muted)] border border-[var(--border-glass)] flex items-center justify-center"
                title="Yopish"
              >
                <X size={16} />
              </button>
            </div>

            {/* Actions Section */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => onBulkAction('restore')}
                className="flex-1 sm:flex-none h-9 sm:h-10 px-4 rounded-lg bg-emerald-600/10 text-emerald-500 border border-emerald-500/25 font-black text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-emerald-600 hover:text-white transition-all active:scale-95 whitespace-nowrap"
              >
                <RotateCcw size={13} />
                <span>Tiklash</span>
              </button>

              <button
                type="button"
                onClick={() => onBulkAction('delete')}
                className="flex-1 sm:flex-none h-9 sm:h-10 px-4 rounded-lg bg-red-600/10 text-red-500 border border-red-500/25 font-black text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-red-600 hover:text-white transition-all active:scale-95 whitespace-nowrap"
              >
                <Trash2 size={13} />
                <span>O&apos;chirish</span>
              </button>

              <div className="w-[1px] h-7 bg-[var(--border-glass)] mx-1 hidden sm:block"></div>

              <button
                type="button"
                onClick={() => setMarkedItems({})}
                className="hidden sm:flex w-10 h-10 !p-0 shrink-0 rounded-lg bg-[var(--bg-void)] text-[var(--text-muted)] border border-[var(--border-glass)] items-center justify-center hover:bg-[var(--gold)]/10 hover:text-[var(--text-primary)] transition-all active:scale-95"
                title="Yopish"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      <ArchiveHeader searchQuery={localSearch} onSearchChange={setLocalSearch} />

      <ArchiveTabs tabs={tabs} activeTab={activeTab} setActiveTab={handleTabChange} />

      <ArchiveTable
        type={activeTab}
        data={currentQuery.data || []}
        isLoading={currentQuery.isLoading}
        onRestore={onRestore}
        onDelete={onDelete}
        hasNextPage={currentQuery.hasNextPage}
        isFetchingNextPage={currentQuery.isFetchingNextPage}
        fetchNextPage={currentQuery.fetchNextPage}
        markedItems={markedItems}
        onToggleMark={onToggleMark}
        onSelectAll={(all) => {
          const next = {};
          all.forEach(item => next[item.id] = true);
          setMarkedItems(next);
        }}
        onClearAll={() => setMarkedItems({})}
      />
    </div>
  );
}
