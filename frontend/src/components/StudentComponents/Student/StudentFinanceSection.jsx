import React, { useState, useMemo } from "react";
import { Wallet, CreditCard } from "lucide-react";
import StudentWalletTab from "./StudentWalletTab";
import StudentHistorySection from "./StudentHistorySection";

export default function StudentFinanceSection({
  studentData,
  payments = [],
  extraTransactions,
  ledgerTransactions,
  transfers,
  userRole,
  handlePaymentConfirm,
  handleDeleteHistory,
  canConfirmPayment,
  studentStatus,
  dispatch,
  historyLoading = false,
  generatePaymentMutation,
}) {
  const [activeTab, setActiveTab] = useState("history"); // 'wallet' or 'history'

  const unpaidCount = useMemo(
    () => (payments || []).filter((p) => !p.is_paid).length,
    [payments]
  );

  return (
    <div className="space-y-4">
      {/* TABS NAVIGATION */}
      <div className="grid grid-cols-2 sm:inline-flex items-center gap-1.5 p-1 rounded-2xl bg-[var(--bg-panel)] border border-[var(--border-glass)] shadow-sm">
        <button
          type="button"
          onClick={() => setActiveTab("history")}
          className={`flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-black rounded-xl transition-all ${
            activeTab === "history"
              ? "bg-[var(--gold)] text-white shadow-md shadow-[var(--gold)]/20"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-void)]/60"
          }`}
        >
          <CreditCard size={15} />
          <span>To&apos;lov qilish</span>
          {unpaidCount > 0 && (
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-black leading-none ${
                activeTab === "history"
                  ? "bg-white/25 text-white"
                  : "bg-rose-500/15 text-rose-500 border border-rose-500/30"
              }`}
            >
              {unpaidCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("wallet")}
          className={`flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-black rounded-xl transition-all ${
            activeTab === "wallet"
              ? "bg-[var(--gold)] text-white shadow-md shadow-[var(--gold)]/20"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-void)]/60"
          }`}
        >
          <Wallet size={15} />
          <span>Hamyon &amp; Balans</span>
        </button>
      </div>

      {/* TABS CONTENT */}
      <div className="animate-in fade-in duration-300">
        {activeTab === "wallet" && (
          <StudentWalletTab
            studentData={studentData}
            payments={payments}
            extraTransactions={extraTransactions}
            ledgerTransactions={ledgerTransactions}
            canConfirmPayment={canConfirmPayment}
            dispatch={dispatch}
          />
        )}

        {activeTab === "history" && (
          <StudentHistorySection
            payments={payments}
            extraTransactions={extraTransactions}
            transfers={transfers}
            canConfirmPayment={canConfirmPayment}
            userRole={userRole}
            handlePaymentConfirm={handlePaymentConfirm}
            handleDeleteHistory={handleDeleteHistory}
            studentStatus={studentStatus}
            dispatch={dispatch}
            isLoading={historyLoading}
            generatePaymentMutation={generatePaymentMutation}
            studentData={studentData}
          />
        )}
      </div>
    </div>
  );
}
