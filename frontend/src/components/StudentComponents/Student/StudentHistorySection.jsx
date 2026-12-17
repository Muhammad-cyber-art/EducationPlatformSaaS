import React, { useState, useMemo } from "react";
import {
  History,
  CheckCircle2,
  Trash2,
  XCircle,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  LogIn,
  CreditCard,
  Clock,
  GraduationCap,
  Filter,
  Loader2,
  AlertCircle,
  Calendar,
  AlertTriangle,
  Percent,
} from "lucide-react";
import {
  getPaymentStatus,
  formatUzMonth,
  formatUzMonthShort,
  formatUzs,
} from "./paymentStatus";

const INITIAL_LIMIT = 5;

const StudentHistorySection = ({
  payments = [],
  transfers = [],
  canConfirmPayment,
  userRole,
  handlePaymentConfirm,
  handleDeleteHistory,
  studentStatus,
  isLoading = false,
}) => {
  const [selectedGroup, setSelectedGroup] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all"); // 'all' | 'debt' | 'partial' | 'paid'
  const [isExpanded, setIsExpanded] = useState(false);

  const availableGroups = useMemo(() => {
    const names = new Set();
    payments.forEach((p) => {
      if (p.group_name) names.add(p.group_name);
    });
    return Array.from(names);
  }, [payments]);

  const counts = useMemo(() => {
    let debt = 0;
    let partial = 0;
    let paid = 0;
    let totalDebtAmount = 0;
    let totalPaidAmount = 0;

    payments.forEach((p) => {
      const st = getPaymentStatus(p);
      if (p.is_paid) {
        paid++;
        totalPaidAmount += Number(p.paid_amount ?? p.amount ?? 0);
      } else if (p.is_partial) {
        partial++;
        totalPaidAmount += Number(st.paidAmount || 0);
        totalDebtAmount += Number(st.remainingAmount || 0);
      } else {
        debt++;
        totalDebtAmount += Number(p.remaining_amount ?? p.amount ?? 0);
      }
    });

    return {
      debt,
      partial,
      paid,
      total: payments.length,
      totalDebtAmount,
      totalPaidAmount,
    };
  }, [payments]);

  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      if (selectedGroup && p.group_name !== selectedGroup) return false;
      if (selectedStatus === "debt") return !p.is_paid && !p.is_partial;
      if (selectedStatus === "partial") return !!p.is_partial && !p.is_paid;
      if (selectedStatus === "paid") return !!p.is_paid;
      return true;
    });
  }, [payments, selectedGroup, selectedStatus]);

  const visiblePayments = useMemo(() => {
    if (isExpanded) return filteredPayments;
    return filteredPayments.slice(0, INITIAL_LIMIT);
  }, [filteredPayments, isExpanded]);

  const hasHiddenPayments = filteredPayments.length > INITIAL_LIMIT;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* TO'LOVLAR TARIXI KARTASI */}
      <div className="lux-card !p-0 overflow-hidden border border-[var(--border-glass)] shadow-xl">
        {/* 1. HEADER */}
        <div className="p-4 sm:p-5 border-b border-[var(--border-glass)] bg-[var(--bg-void)]/50 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--gold)]/10 border border-[var(--gold)]/25 flex items-center justify-center text-[var(--gold)] shrink-0">
                <History size={19} />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base sm:text-lg font-black text-[var(--text-primary)] tracking-tight">
                    To&apos;lovlar tarixi
                  </h3>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[var(--gold)]/10 text-[var(--gold)] border border-[var(--gold)]/25">
                    {payments.length} oy
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Oylik shartnomalar va qarzdorlik qaydlari
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {counts.debt > 0 && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-500 text-xs font-bold">
                  <AlertCircle size={13} />
                  {counts.debt} ta qarzdorlik
                </span>
              )}
              {counts.partial > 0 && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-500 text-xs font-bold">
                  <Clock size={13} />
                  {counts.partial} ta qisman
                </span>
              )}
            </div>
          </div>

          {payments.length > 0 && (
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <div className="px-3.5 py-2.5 rounded-xl bg-[var(--bg-panel)] border border-[var(--border-glass)]">
                <p className="text-[11px] font-semibold text-[var(--text-muted)]">Jami to&apos;langan</p>
                <p className="text-sm sm:text-base font-black text-emerald-500 tabular-nums mt-0.5">
                  {formatUzs(counts.totalPaidAmount)}
                </p>
              </div>
              <div className="px-3.5 py-2.5 rounded-xl bg-[var(--bg-panel)] border border-[var(--border-glass)]">
                <p className="text-[11px] font-semibold text-[var(--text-muted)]">Qolgan qarzdorlik</p>
                <p
                  className={`text-sm sm:text-base font-black tabular-nums mt-0.5 ${
                    counts.totalDebtAmount > 0 ? "text-rose-500" : "text-emerald-500"
                  }`}
                >
                  {formatUzs(counts.totalDebtAmount)}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* 2. FILTRLAR PANELI */}
        {payments.length > 0 && (
          <div className="px-4 py-3 bg-[var(--bg-void)]/25 border-b border-[var(--border-glass)] space-y-2.5">
            {availableGroups.length > 1 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-bold text-[var(--text-muted)] mr-1 inline-flex items-center gap-1 shrink-0">
                  <GraduationCap size={13} className="text-[var(--gold)]" /> Guruh:
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedGroup("");
                    setIsExpanded(false);
                  }}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all active:scale-95 border ${
                    !selectedGroup
                      ? "bg-[var(--gold)] text-white border-[var(--gold)] shadow-sm"
                      : "bg-[var(--bg-panel)] text-[var(--text-secondary)] border-[var(--border-glass)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  Barchasi ({payments.length})
                </button>
                {availableGroups.map((groupName) => {
                  const isSelected = selectedGroup === groupName;
                  const groupCount = payments.filter((p) => p.group_name === groupName).length;
                  return (
                    <button
                      type="button"
                      key={groupName}
                      onClick={() => {
                        setSelectedGroup(groupName);
                        setIsExpanded(false);
                      }}
                      title={groupName}
                      className={`max-w-[180px] truncate px-3 py-1 rounded-xl text-xs font-bold transition-all active:scale-95 border ${
                        isSelected
                          ? "bg-[var(--gold)] text-white border-[var(--gold)] shadow-sm"
                          : "bg-[var(--bg-panel)] text-[var(--text-secondary)] border-[var(--border-glass)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {groupName} ({groupCount})
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-bold text-[var(--text-muted)] mr-1 inline-flex items-center gap-1 shrink-0">
                <Filter size={12} className="text-[var(--gold)]" /> Holat:
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedStatus("all");
                  setIsExpanded(false);
                }}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition-all active:scale-95 border ${
                  selectedStatus === "all"
                    ? "bg-[var(--gold)] text-white border-[var(--gold)] shadow-sm"
                    : "bg-[var(--bg-panel)] text-[var(--text-secondary)] border-[var(--border-glass)] hover:text-[var(--text-primary)]"
                }`}
              >
                Barchasi ({counts.total})
              </button>
              {counts.debt > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStatus("debt");
                    setIsExpanded(false);
                  }}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all active:scale-95 border inline-flex items-center gap-1.5 ${
                    selectedStatus === "debt"
                      ? "bg-rose-500 text-white border-rose-500 shadow-sm"
                      : "bg-[var(--bg-panel)] text-rose-500 border-[var(--border-glass)] hover:border-rose-500/40"
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  Qarzdorlik ({counts.debt})
                </button>
              )}
              {counts.partial > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStatus("partial");
                    setIsExpanded(false);
                  }}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all active:scale-95 border inline-flex items-center gap-1.5 ${
                    selectedStatus === "partial"
                      ? "bg-amber-500 text-white border-amber-500 shadow-sm"
                      : "bg-[var(--bg-panel)] text-amber-500 border-[var(--border-glass)] hover:border-amber-500/40"
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  Qisman ({counts.partial})
                </button>
              )}
              {counts.paid > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStatus("paid");
                    setIsExpanded(false);
                  }}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all active:scale-95 border inline-flex items-center gap-1.5 ${
                    selectedStatus === "paid"
                      ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                      : "bg-[var(--bg-panel)] text-emerald-500 border-[var(--border-glass)] hover:border-emerald-500/40"
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  To&apos;langan ({counts.paid})
                </button>
              )}
            </div>
          </div>
        )}

        {/* 3. TO'LOVLAR RO'YXATI */}
        <div className="divide-y divide-[var(--border-glass)]">
          {isLoading && payments.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3">
              <Loader2 size={30} className="animate-spin text-[var(--gold)]" />
              <p className="text-xs font-bold text-[var(--text-muted)]">
                To&apos;lovlar yuklanmoqda...
              </p>
            </div>
          ) : visiblePayments.length > 0 ? (
            visiblePayments.map((p) => {
              const status = getPaymentStatus(p);
              const totalContract = Number(p.amount || 0);
              const paidNum = Number(p.paid_amount ?? (p.is_paid ? p.amount : 0) ?? 0);
              const remainingNum = Number(
                status.remainingAmount ?? p.remaining_amount ?? Math.max(0, totalContract - paidNum)
              );
              const paidPercent =
                totalContract > 0 ? Math.min(100, Math.round((paidNum / totalContract) * 100)) : 0;

              return (
                <div
                  key={p.id}
                  className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3.5 hover:bg-[var(--gold)]/[0.03] transition-colors"
                >
                  {/* Chap qism: Oy, Guruh va Dars tafsiloti */}
                  <div className="flex items-start gap-3 sm:gap-3.5 min-w-0 flex-1">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center font-black text-xs border shrink-0 shadow-sm ${status.badgeClass}`}
                    >
                      {formatUzMonthShort(p.month)}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm sm:text-base font-black text-[var(--text-primary)] tracking-tight">
                          {formatUzMonth(p.month)}
                        </h4>
                        <span className="text-[11px] font-mono text-[var(--text-muted)]">
                          #{p.id}
                        </span>
                      </div>

                      {p.group_name && (
                        <div className="flex items-center">
                          <span
                            title={p.group_name}
                            className="inline-flex items-center gap-1 max-w-full sm:max-w-[280px] truncate px-2.5 py-0.5 rounded-lg bg-[var(--bg-void)] border border-[var(--border-glass)] text-[11px] font-bold text-[var(--gold)]"
                          >
                            <GraduationCap size={12} className="shrink-0" />
                            <span className="truncate">{p.group_name}</span>
                          </span>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[var(--text-muted)]">
                        <span className="inline-flex items-center gap-1">
                          <Calendar size={12} className="text-[var(--gold)]" />
                          {p.lessons_count || 0} ta dars
                        </span>

                        {p.absences_count > 0 && (
                          <span className="inline-flex items-center gap-1 text-rose-500">
                            <AlertTriangle size={12} />
                            {p.absences_count} kun qoldirgan
                          </span>
                        )}

                        {Number(p.refund_amount) > 0 && (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-bold ${
                              p.refund_ignored
                                ? "bg-[var(--bg-void)] border-[var(--border-glass)] text-[var(--text-muted)] line-through"
                                : "bg-emerald-500/10 border-emerald-500/25 text-emerald-500"
                            }`}
                          >
                            <Percent size={11} />
                            Chegirma: {formatUzs(p.refund_amount)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* O'ng qism: Summa, Holat va Tugmalar */}
                  <div className="flex items-center justify-between md:justify-end gap-3 sm:gap-4 border-t md:border-t-0 border-[var(--border-glass)] pt-3 md:pt-0 shrink-0">
                    <div className="text-left md:text-right space-y-1 min-w-[140px]">
                      {p.is_paid ? (
                        <>
                          <p className="text-base sm:text-lg font-black text-[var(--text-primary)] tabular-nums leading-tight">
                            {formatUzs(p.paid_amount ?? p.amount)}
                          </p>
                          <div className="inline-flex items-center gap-1 text-xs font-bold text-emerald-500">
                            <CheckCircle2 size={13} />
                            <span>To&apos;langan</span>
                          </div>
                          {p.paid_amount != null && Number(p.paid_amount) !== totalContract && (
                            <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                              Shartnoma: {formatUzs(totalContract)}
                            </p>
                          )}
                        </>
                      ) : p.is_partial ? (
                        <>
                          <p className="text-base sm:text-lg font-black text-amber-500 tabular-nums leading-tight">
                            {formatUzs(paidNum)}
                          </p>
                          <p className="text-xs font-bold text-rose-500 tabular-nums">
                            Qoldiq: {formatUzs(remainingNum)}
                          </p>
                          <div className="w-full max-w-[150px] md:ml-auto h-1.5 rounded-full bg-[var(--bg-void)] overflow-hidden border border-[var(--border-glass)]">
                            <div
                              className="h-full bg-amber-500 rounded-full transition-all"
                              style={{ width: `${paidPercent}%` }}
                            />
                          </div>
                        </>
                      ) : (
                        <>
                          <p className="text-base sm:text-lg font-black text-rose-500 tabular-nums leading-tight">
                            {formatUzs(p.remaining_amount ?? p.amount)}
                          </p>
                          <div className="inline-flex items-center gap-1 text-xs font-bold text-rose-500">
                            <XCircle size={13} />
                            <span>Qarzdorlik</span>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {!p.is_paid && canConfirmPayment && studentStatus !== "discount" && (
                        <button
                          type="button"
                          onClick={() => handlePaymentConfirm(p.id)}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border font-black text-xs transition-all active:scale-95 shadow-sm ${
                            p.is_partial
                              ? "bg-amber-500/15 text-amber-500 border-amber-500/35 hover:bg-amber-500 hover:text-white"
                              : "bg-emerald-500/15 text-emerald-500 border-emerald-500/35 hover:bg-emerald-500 hover:text-white"
                          }`}
                        >
                          <CreditCard size={14} />
                          <span>{p.is_partial ? "Davom etish" : "To'lash"}</span>
                        </button>
                      )}

                      {(userRole === "super_admin" || userRole === "admin") && !p.is_verified && (
                        <button
                          type="button"
                          onClick={() => handleDeleteHistory(p.id)}
                          className="p-2 rounded-xl border border-transparent text-rose-500/75 hover:text-rose-500 hover:bg-rose-500/10 hover:border-rose-500/20 transition-all"
                          title="O'chirish"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                      {p.is_verified && (
                        <div
                          className="p-2 text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 rounded-xl"
                          title="Super admin tasdiqlagan"
                        >
                          <CheckCircle2 size={16} />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-12 text-center text-[var(--text-muted)]">
              <History size={32} className="mx-auto mb-2 opacity-30" />
              <p className="text-xs font-bold">
                Ushbu filtr bo&apos;yicha to&apos;lovlar mavjud emas
              </p>
              {(selectedGroup || selectedStatus !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedGroup("");
                    setSelectedStatus("all");
                  }}
                  className="mt-2 text-xs font-bold text-[var(--gold)] hover:underline"
                >
                  Filtrlarni tozalash
                </button>
              )}
            </div>
          )}
        </div>

        {/* 4. BARCHA TO'LOVLARNI KO'RISH */}
        {hasHiddenPayments && (
          <div className="p-3 bg-[var(--bg-void)]/40 border-t border-[var(--border-glass)] text-center">
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="w-full py-2.5 px-4 rounded-xl bg-[var(--gold)]/10 hover:bg-[var(--gold)]/20 text-[var(--gold)] border border-[var(--gold)]/25 transition-all font-black text-xs inline-flex items-center justify-center gap-2 active:scale-[0.99]"
            >
              {isExpanded ? (
                <>
                  <ChevronUp size={15} />
                  <span>Kamroq ko&apos;rsatish (Dastlabki {INITIAL_LIMIT} ta)</span>
                </>
              ) : (
                <>
                  <ChevronDown size={15} />
                  <span>
                    Barcha to&apos;lovlarni ko&apos;rish (+{filteredPayments.length - INITIAL_LIMIT} ta oy)
                  </span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* GURUHLAR TRANSFERI TARIXI */}
      {transfers.length > 0 && (
        <div className="lux-card !p-0 overflow-hidden border border-[var(--border-glass)] shadow-sm">
          <div className="p-4 sm:p-5 border-b border-[var(--border-glass)] flex items-center justify-between bg-sky-500/5">
            <div className="flex items-center gap-2.5">
              <History size={18} className="text-sky-500" />
              <span className="text-xs sm:text-sm font-black text-sky-500">
                Guruh almashtirish tarixi
              </span>
            </div>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-sky-500/10 text-sky-500 border border-sky-500/20">
              {transfers.length} ta
            </span>
          </div>
          <div className="divide-y divide-[var(--border-glass)]">
            {transfers.map((tr) => (
              <div
                key={tr.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-sky-500/[0.02] transition-all"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-sky-500/10 flex items-center justify-center text-sky-500 shrink-0">
                    <LogIn size={16} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-black text-[var(--text-primary)] flex items-center gap-2 flex-wrap">
                      <span className="truncate max-w-[160px]">{tr.from_group_name}</span>
                      <ChevronRight size={13} className="text-[var(--gold)] shrink-0" />
                      <span className="truncate max-w-[160px]">{tr.to_group_name}</span>
                    </p>
                    <div className="flex items-center gap-2 mt-0.5 text-[11px] font-semibold text-[var(--text-muted)]">
                      <span>{tr.transfer_date}</span>
                      <span>•</span>
                      <span className="text-[var(--gold)]">{tr.marked_by_name}</span>
                    </div>
                  </div>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <span className="text-xs sm:text-sm font-black text-[var(--gold)] tabular-nums">
                    {formatUzs(tr.new_group_fee)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentHistorySection;
