import React, { useState } from "react";
import {
  Wallet,
  TrendingDown,
  TrendingUp,
  FileText,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle2,
  XCircle,
  GraduationCap,
  Calendar,
  AlertTriangle,
  Percent,
} from "lucide-react";
import {
  getPaymentStatus,
  formatUzMonth,
  formatUzMonthShort,
  formatUzDate,
  formatUzs,
} from "./paymentStatus";

export default function StudentWalletTab({
  studentData,
  payments = [],
  ledgerTransactions = [],
}) {
  const [activeSubTab, setActiveSubTab] = useState("ledger"); // 'ledger' | 'invoices'

  const financeProfile = studentData?.finance_profile || {};
  const balance = Number(financeProfile.balance || 0);
  const deposit = balance > 0 ? balance : 0;
  const debtDisplay = balance < 0 ? Math.abs(balance) : 0;

  const ledger = ledgerTransactions || [];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* BALANS QISQACHA KPI KARTALARI */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="lux-card !p-4 border border-[var(--border-glass)] flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-[var(--text-muted)]">Joriy balans</p>
            <p
              className={`text-lg sm:text-xl font-black tabular-nums mt-1 ${
                balance > 0
                  ? "text-emerald-500"
                  : balance < 0
                  ? "text-rose-500"
                  : "text-[var(--text-primary)]"
              }`}
            >
              {balance < 0 ? `-${formatUzs(Math.abs(balance))}` : formatUzs(balance)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[var(--gold)]/10 border border-[var(--gold)]/25 text-[var(--gold)] flex items-center justify-center shrink-0">
            <Wallet size={19} />
          </div>
        </div>

        <div className="lux-card !p-4 border border-rose-500/20 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-[var(--text-muted)]">Umumiy qarzdorlik</p>
            <p
              className={`text-lg sm:text-xl font-black tabular-nums mt-1 ${
                debtDisplay > 0 ? "text-rose-500" : "text-emerald-500"
              }`}
            >
              {formatUzs(debtDisplay)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 flex items-center justify-center shrink-0">
            <TrendingDown size={19} />
          </div>
        </div>

        <div className="lux-card !p-4 border border-emerald-500/20 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-[var(--text-muted)]">Avans (Depozit)</p>
            <p className="text-lg sm:text-xl font-black text-emerald-500 tabular-nums mt-1">
              {formatUzs(deposit)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 flex items-center justify-center shrink-0">
            <TrendingUp size={19} />
          </div>
        </div>
      </div>

      {/* TRANZAKSIYALAR VA SHARTNOMALAR */}
      <div className="lux-card !p-0 overflow-hidden border border-[var(--border-glass)] shadow-xl">
        <div className="grid grid-cols-2 border-b border-[var(--border-glass)] bg-[var(--bg-void)]/50">
          <button
            type="button"
            className={`py-3.5 px-3 text-xs sm:text-sm font-black transition-all border-b-2 ${
              activeSubTab === "ledger"
                ? "border-[var(--gold)] text-[var(--gold)] bg-[var(--gold)]/5"
                : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-void)]/60"
            }`}
            onClick={() => setActiveSubTab("ledger")}
          >
            Tranzaksiyalar ({ledger.length})
          </button>
          <button
            type="button"
            className={`py-3.5 px-3 text-xs sm:text-sm font-black transition-all border-b-2 ${
              activeSubTab === "invoices"
                ? "border-[var(--gold)] text-[var(--gold)] bg-[var(--gold)]/5"
                : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-void)]/60"
            }`}
            onClick={() => setActiveSubTab("invoices")}
          >
            Shartnomalar ({payments.length})
          </button>
        </div>

        <div>
          {activeSubTab === "ledger" && (
            <div className="divide-y divide-[var(--border-glass)]">
              {ledger.length > 0 ? (
                ledger.map((item, idx) => {
                  const isCancelled = item.status === "cancelled";
                  const isReversal = item.record_type === "reversal";
                  const isRefund = item.record_type === "refund";
                  const amount = Number(item.amount || 0);

                  let badgeClass = "bg-emerald-500/10 text-emerald-500 border-emerald-500/25";
                  let Icon = ArrowUpRight;
                  let label = "Kirim";

                  if (isCancelled) {
                    badgeClass = "bg-slate-500/10 text-[var(--text-muted)] border-[var(--border-glass)]";
                    label = "Bekor qilindi";
                  } else if (isRefund) {
                    badgeClass = "bg-rose-500/10 text-rose-500 border-rose-500/25";
                    Icon = ArrowDownRight;
                    label = "Qaytarildi";
                  } else if (isReversal) {
                    badgeClass = "bg-amber-500/10 text-amber-500 border-amber-500/25";
                    Icon = ArrowDownRight;
                    label = "Qayta hisob";
                  }

                  const details = item.payment_details || {};
                  const hasRefund = Number(details.refund_amount || 0) > 0;
                  const paymentMethod =
                    details.payment_method_display || item.category_display || "To'lov";
                  const markedBy = item.marked_by_name || "Noma'lum";

                  return (
                    <div
                      key={item.id || idx}
                      className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 hover:bg-[var(--gold)]/[0.03] transition-colors ${
                        isCancelled ? "opacity-55" : ""
                      }`}
                    >
                      <div className="flex items-start gap-3.5 flex-1 min-w-0">
                        <div className={`p-2.5 rounded-xl border shrink-0 ${badgeClass}`}>
                          <Icon size={18} />
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4
                              className={`font-black text-base tabular-nums ${
                                isCancelled
                                  ? "line-through text-[var(--text-muted)]"
                                  : "text-[var(--text-primary)]"
                              }`}
                            >
                              {formatUzs(amount)}
                            </h4>
                            <span
                              className={`px-2 py-0.5 rounded-lg border text-[11px] font-bold ${badgeClass}`}
                            >
                              {label}
                            </span>
                            {item.is_verified && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-500 text-[11px] font-bold">
                                <CheckCircle2 size={12} />
                                Tasdiqlangan
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-[var(--text-muted)]">
                            <span className="text-[var(--text-secondary)]">{paymentMethod}</span>
                            <span>•</span>
                            <span>{formatUzDate(item.date)}</span>
                            <span>•</span>
                            <span className="text-[var(--gold)]">{markedBy}</span>
                          </div>

                          <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                            <span className="font-bold text-[var(--text-primary)] truncate max-w-[180px]">
                              {item.group_name || "Ta'lim xizmati"}
                            </span>
                            {(item.description || item.notes) && (
                              <>
                                <span className="opacity-50 shrink-0">—</span>
                                <span className="truncate text-[var(--text-muted)]">
                                  {item.description || item.notes}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0 border-t sm:border-t-0 border-[var(--border-glass)] pt-2.5 sm:pt-0 text-right">
                        {details.month ? (
                          <span className="text-xs font-black text-[var(--gold)]">
                            {formatUzMonth(details.month)}
                          </span>
                        ) : (
                          <span />
                        )}
                        {hasRefund && (
                          <span className="text-[11px] font-bold text-amber-500">
                            {details.refund_ignored ? "Bekor chegirma:" : "Chegirma:"}{" "}
                            {formatUzs(details.refund_amount)}
                          </span>
                        )}
                        <span className="text-[11px] font-mono text-[var(--text-muted)]">
                          Ref: {item.related_id?.split("-").slice(-2).join("-") || item.id}
                        </span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="p-10 text-center text-[var(--text-muted)]">
                  <FileText className="mx-auto mb-2 opacity-25" size={40} />
                  <p className="text-xs font-bold">Tranzaksiyalar topilmadi</p>
                </div>
              )}
            </div>
          )}

          {activeSubTab === "invoices" && (
            <div className="divide-y divide-[var(--border-glass)]">
              {payments && payments.length > 0 ? (
                payments.map((p) => {
                  const status = getPaymentStatus(p);
                  const contractNum = Number(p.amount || 0);
                  const paidNum = Number(p.paid_amount ?? (p.is_paid ? p.amount : 0) ?? 0);
                  const remainingNum = Number(
                    status.remainingAmount ?? p.remaining_amount ?? Math.max(0, contractNum - paidNum)
                  );

                  return (
                    <div
                      key={p.id}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 hover:bg-[var(--gold)]/[0.03] transition-colors"
                    >
                      <div className="flex items-start gap-3.5 flex-1 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-xl flex items-center justify-center font-black text-xs border shrink-0 shadow-sm ${status.badgeClass}`}
                        >
                          {formatUzMonthShort(p.month)}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm sm:text-base font-black text-[var(--text-primary)] tracking-tight">
                              {formatUzMonth(p.month)}
                            </p>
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
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-500 font-bold">
                                <Percent size={11} />
                                {p.refund_ignored ? "Bekor chegirma:" : "Chegirma:"}{" "}
                                {formatUzs(p.refund_amount)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 border-t sm:border-t-0 border-[var(--border-glass)] pt-3 sm:pt-0 shrink-0">
                        <div className="text-left sm:text-right space-y-0.5">
                          {p.is_paid ? (
                            <>
                              <p className="text-base font-black text-[var(--text-primary)] tabular-nums">
                                {formatUzs(paidNum)}
                              </p>
                              <div className="inline-flex items-center gap-1 text-xs font-bold text-emerald-500">
                                <CheckCircle2 size={13} />
                                <span>To&apos;langan</span>
                              </div>
                              <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                                Shartnoma: {formatUzs(contractNum)}
                              </p>
                            </>
                          ) : p.is_partial ? (
                            <>
                              <p className="text-base font-black text-amber-500 tabular-nums">
                                {formatUzs(paidNum)}
                              </p>
                              <div className="inline-flex items-center gap-1 text-xs font-bold text-amber-500">
                                <Clock size={13} />
                                <span>Bo&apos;lib to&apos;langan</span>
                              </div>
                              <p className="text-[11px] font-bold text-rose-500 tabular-nums">
                                Qolgan: {formatUzs(remainingNum)}
                              </p>
                            </>
                          ) : (
                            <>
                              <p className="text-base font-black text-rose-500 tabular-nums">
                                {formatUzs(contractNum)}
                              </p>
                              <div className="inline-flex items-center gap-1 text-xs font-bold text-rose-500">
                                <XCircle size={13} />
                                <span>To&apos;lanmagan</span>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="p-10 text-center text-[var(--text-muted)]">
                  <FileText className="mx-auto mb-2 opacity-25" size={40} />
                  <p className="text-xs font-bold">Shartnomalar topilmadi</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
