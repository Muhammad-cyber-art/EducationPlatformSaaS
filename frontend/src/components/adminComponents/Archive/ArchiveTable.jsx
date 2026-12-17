import React from "react";
import { User, Users, Layers, RotateCcw, Trash2, Loader2, Check, Phone, Calendar, UserCheck } from "lucide-react";

const formatDate = (dateString) => {
  if (!dateString) return "---";
  return new Date(dateString).toLocaleDateString(undefined, {
    year: "numeric", month: "short", day: "numeric",
  });
};

const getEmptyLabel = (type) => {
  if (type === "students") return "o'quvchilar";
  if (type === "lids") return "lidlar";
  if (type === "staff") return "xodimlar";
  return "guruhlar";
};

const getSecondaryMeta = (type, item) => {
  if (type === "students") return item.last_group_name || "Guruhsiz";
  if (type === "lids") return item.subject || "Fan tanlanmagan";
  if (type === "staff") return item.role || "Xodim";
  return item.subject || "Umumiy";
};

const LoadingState = () => (
  <div className="flex flex-col items-center justify-center py-20 sm:py-32">
    <Loader2 className="animate-spin text-[var(--gold)] mb-4" size={32} />
    <p className="text-[11px] font-bold tracking-wider text-[var(--text-muted)]">Ma&apos;lumotlar yuklanmoqda...</p>
  </div>
);

const EmptyState = ({ label }) => (
  <div className="lux-card !rounded-xl !py-16 sm:!py-24 flex flex-col items-center justify-center text-center text-[var(--text-muted)]">
    <Layers size={40} className="mb-4 opacity-25" />
    <p className="text-xs font-black uppercase tracking-widest text-[var(--text-primary)] mb-1">Arxiv bo&apos;sh</p>
    <p className="text-[11px] font-medium opacity-70">Arxivlangan {label} topilmadi.</p>
  </div>
);

const CustomCheckbox = ({ checked, onChange, label }) => (
  <button
    type="button"
    onClick={onChange}
    aria-label={label || "Tanlash"}
    className={`w-4 h-4 !p-0 !rounded border flex items-center justify-center transition-all shrink-0 ${
      checked
        ? "bg-[var(--gold)] border-transparent text-white shadow-[0_0_8px_rgba(184,134,11,0.4)]"
        : "border-[var(--text-muted)]/40 bg-[var(--bg-void)] text-transparent hover:border-[var(--gold)]/60"
    }`}
    style={{ "--btn-radius": "4px" }}
  >
    {checked && <Check size={11} strokeWidth={3} />}
  </button>
);

const TypeIcon = ({ type, compact = false }) => {
  const colorClass =
    type === "staff"
      ? "text-indigo-400"
      : type === "lids"
        ? "text-teal-400"
        : type === "groups"
          ? "text-orange-400"
          : "text-[var(--gold)]";
  const Icon = type === "staff" ? Users : type === "groups" ? Layers : User;

  return (
    <div
      className={`${
        compact ? "w-8 h-8 rounded-md" : "w-9 h-9 rounded-lg"
      } bg-[var(--bg-void)] border border-[var(--border-glass)] flex items-center justify-center shrink-0 ${colorClass}`}
    >
      <Icon size={compact ? 15 : 17} />
    </div>
  );
};

const ArchiveTable = ({
  type,
  data,
  isLoading,
  onRestore,
  onDelete,
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
  markedItems = {},
  onToggleMark,
  onSelectAll,
  onClearAll
}) => {
  if (isLoading) return <LoadingState />;
  if (data.length === 0) return <EmptyState label={getEmptyLabel(type)} />;

  const markedCount = Object.keys(markedItems).length;
  const allSelected = markedCount === data.length && data.length > 0;

  return (
    <div className="space-y-3">
      {/* MOBILE CARD LIST (< md) */}
      <div className="md:hidden space-y-2" style={{ "--btn-radius": "5px" }}>
        <div className="flex items-center justify-between px-2.5 py-2 rounded-md bg-[var(--bg-panel)] border border-[var(--border-glass)]">
          <label
            onClick={() => (allSelected ? onClearAll() : onSelectAll(data))}
            className="flex items-center gap-2 text-[11px] font-bold text-[var(--text-secondary)] cursor-pointer select-none"
          >
            <CustomCheckbox
              checked={allSelected}
              onChange={(e) => {
                e.stopPropagation();
                if (allSelected) onClearAll();
                else onSelectAll(data);
              }}
              label="Barchasini tanlash"
            />
            <span>Barchasini tanlash ({data.length})</span>
          </label>
          {markedCount > 0 && (
            <span className="text-[10px] font-black text-[var(--gold)]">
              {markedCount} ta tanlandi
            </span>
          )}
        </div>

        {data.map((item) => {
          const isMarked = !!markedItems[item.id];
          const secondaryMeta = getSecondaryMeta(type, item);
          return (
            <div
              key={item.id}
              className={`lux-card !rounded-[6px] !px-2.5 !py-2.5 transition-all ${
                isMarked
                  ? "border-[var(--gold)] bg-[var(--gold)]/5"
                  : "border-[var(--border-glass)]"
              }`}
              style={{ borderRadius: "6px" }}
            >
              {/* Row 1: Checkbox + Icon + Name + Actions */}
              <div className="flex items-center justify-between gap-2 min-w-0">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <CustomCheckbox
                    checked={isMarked}
                    onChange={() => onToggleMark(item.id)}
                    label={`${item.full_name} tanlash`}
                  />
                  <TypeIcon type={type} compact />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-extrabold text-[var(--text-primary)] capitalize tracking-tight truncate leading-tight">
                      {item.full_name}
                    </p>
                    <p className="text-[10px] font-semibold text-[var(--text-secondary)] truncate mt-0.5">
                      {secondaryMeta}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onRestore(item.id)}
                    className="h-8 !px-2.5 !py-0 !rounded bg-emerald-500/10 text-emerald-500 border border-emerald-500/25 hover:bg-emerald-500 hover:text-white flex items-center gap-1 text-[10px] font-extrabold tracking-wide transition-all active:scale-95 shrink-0"
                    title="Tiklash"
                  >
                    <RotateCcw size={12} className="shrink-0" />
                    <span>Tiklash</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(item.id)}
                    className="w-8 h-8 !p-0 !rounded bg-red-500/10 text-red-500 border border-red-500/25 hover:bg-red-500 hover:text-white flex items-center justify-center transition-all active:scale-95 shrink-0"
                    title="Butunlay o'chirish"
                  >
                    <Trash2 size={14} className="shrink-0" />
                  </button>
                </div>
              </div>

              {/* Row 2: Phone / Archived date / Archived by */}
              {(item.phone || item.archived_at || item.archived_by_name) && (
                <div className="mt-2 pt-1.5 border-t border-[var(--border-glass)]/60 flex items-center flex-wrap gap-1.5 pl-6">
                  {(type === "staff" || type === "lids" || item.phone) && item.phone && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--bg-void)] border border-[var(--border-glass)] text-[10px] font-bold font-mono text-[var(--gold)]">
                      <Phone size={10} />
                      {item.phone}
                    </span>
                  )}
                  {item.archived_at && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--bg-void)] border border-[var(--border-glass)] text-[10px] font-semibold text-[var(--text-muted)]">
                      <Calendar size={10} />
                      {formatDate(item.archived_at)}
                    </span>
                  )}
                  {item.archived_by_name && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--gold-dim)] text-[10px] font-semibold text-[var(--gold)] truncate max-w-full">
                      <UserCheck size={10} className="shrink-0" />
                      <span className="truncate">{item.archived_by_name}</span>
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* DESKTOP TABLE (>= md) */}
      <div className="hidden md:block lux-card !rounded-2xl !p-0 overflow-hidden" style={{ borderRadius: "16px" }}>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-glass)] text-[10px] font-black uppercase tracking-widest text-[var(--text-muted)]">
                <th className="px-4 py-4 w-12 text-center">
                  <div className="flex items-center justify-center">
                    <CustomCheckbox
                      checked={allSelected}
                      onChange={() => (allSelected ? onClearAll() : onSelectAll(data))}
                      label="Barchasini tanlash"
                    />
                  </div>
                </th>
                <th className="px-4 py-4">
                  {type === "students" ? "O'quvchi ma'lumotlari" : type === "lids" ? "Lid ma'lumotlari" : type === "staff" ? "Xodim ma'lumotlari" : "Guruh nomi"}
                </th>
                <th className="px-4 py-4">
                  {type === "students" ? "Oxirgi faol guruhi" : type === "lids" ? "Qiziqqan fani" : type === "staff" ? "Vazifasi" : "Yo'nalish"}
                </th>
                <th className="px-4 py-4 hidden lg:table-cell">O&apos;chirilgan sana</th>
                <th className="px-4 py-4 text-right">Amallar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-glass)]">
              {data.map((item) => (
                <tr
                  key={item.id}
                  className={`hover:bg-[var(--gold-dim)]/50 transition-colors ${markedItems[item.id] ? "bg-[var(--gold-dim)]/30" : ""}`}
                >
                  <td className="px-4 py-3.5 text-center">
                    <div className="flex items-center justify-center">
                      <CustomCheckbox
                        checked={!!markedItems[item.id]}
                        onChange={() => onToggleMark(item.id)}
                        label={`${item.full_name} tanlash`}
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <TypeIcon type={type} />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[var(--text-primary)] capitalize tracking-tight truncate">
                          {item.full_name}
                        </p>
                        {item.phone && (
                          <p className="text-[11px] font-semibold font-mono text-[var(--gold)] mt-0.5">
                            {item.phone}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-xs font-semibold text-[var(--text-secondary)] capitalize">
                    {getSecondaryMeta(type, item)}
                  </td>
                  <td className="px-4 py-3.5 hidden lg:table-cell">
                    <p className="text-xs font-semibold text-[var(--text-secondary)]">{formatDate(item.archived_at)}</p>
                    {item.archived_by_name && (
                      <p className="text-[10px] font-bold text-[var(--gold)]/80 mt-0.5">
                        Kim tomonidan: {item.archived_by_name}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onRestore(item.id)}
                        className="h-9 !px-3.5 !py-0 rounded-lg bg-emerald-500/10 text-emerald-500 text-[11px] font-extrabold tracking-wide hover:bg-emerald-500 hover:text-white transition-all border border-emerald-500/20 inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <RotateCcw size={13} />
                        <span>Tiklash</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item.id)}
                        className="w-9 h-9 !p-0 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all border border-red-500/20 inline-flex items-center justify-center shrink-0"
                        title="Butunlay o'chirish"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {hasNextPage && (
        <div className="pt-2 flex justify-center">
          <button
            type="button"
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            className="px-6 py-2.5 rounded-lg bg-[var(--gold-dim)] text-[var(--gold)] text-xs font-bold hover:bg-[var(--gold)] hover:text-white transition-all border border-[var(--gold)]/20 disabled:opacity-50"
          >
            {isFetchingNextPage ? <Loader2 className="animate-spin inline mr-2" size={14} /> : "Yana yuklash"}
          </button>
        </div>
      )}
    </div>
  );
};

export default ArchiveTable;
