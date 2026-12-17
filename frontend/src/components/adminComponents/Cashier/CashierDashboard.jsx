import React, { useState, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { 
  Wallet, PlusCircle, TrendingDown, DollarSign, Calendar, 
  RefreshCw, AlertCircle, Building2, Layers, CheckCircle2, 
  ArrowLeft, Users, MinusCircle, Circle, Search, X,
  CreditCard, Receipt 
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

import api from '../../../tokenUpdater/updater';
import { db } from '../../../db/db';
import { useCurrentBranch } from '../../Authorized/useBranchId';
import ColumnTeachersGroups from './ColumnTeachersGroups';
import GroupRoster from './GroupRoster';
import StudentDetailDrawer from './StudentDetailDrawer';
import QuickExpenseModal from './QuickExpenseModal';
import BranchKassaHistoryPanel from './BranchKassaHistoryPanel';
import { formatCurrency } from '../../../utils/formatCurrency';

const getCurrentMonthStr = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};

export default function CashierDashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { currentBranchId, currentBranchName, userInfo } = useCurrentBranch();

  // State
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthStr());
  const [kassaSection, setKassaSection] = useState('desk'); // 'desk' | 'history'
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);
  const [activeTab, setActiveTab] = useState('groups'); // 'groups' | 'debtors'
  const [selectedGroupId, setSelectedGroupId] = useState(null);
  const [mobileView, setMobileView] = useState('groups'); // '< lg' uchun: 'groups' | 'roster'
  const [globalSearch, setGlobalSearch] = useState('');
  const [selectedStudentForDrawer, setSelectedStudentForDrawer] = useState(null);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);

  // Fetch Cashier Desk Data (Hierarchical Teachers -> Groups -> Students + Cash Register Stats)
  const { 
    data: cashierData, 
    isLoading, 
    isFetching, 
    refetch 
  } = useQuery({
    queryKey: ['cashier-desk', currentBranchId, selectedMonth],
    queryFn: async () => {
      // 1. Agar oflayn bo'lsa, tarmoq so'rovini kutmasdan darhol keshdan o'qiymiz (0ms delay)
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        const cached = await db.query_cache.get(`cashier-desk_${currentBranchId}_${selectedMonth}`);
        if (cached?.data) {
          return cached.data;
        }
      }

      try {
        const res = await api.get('/finance/student-payments/cashier-desk/', {
          params: {
            branch_id: currentBranchId,
            month: selectedMonth
          }
        });
        if (res.data) {
          db.query_cache.put({
            query_key: `cashier-desk_${currentBranchId}_${selectedMonth}`,
            data: res.data,
            updated_at: new Date().toISOString()
          }).catch(() => {});
        }
        return res.data;
      } catch (err) {
        try {
          const cached = await db.query_cache.get(`cashier-desk_${currentBranchId}_${selectedMonth}`);
          if (cached?.data) {
            return cached.data;
          }
        } catch (_) {}
        throw err;
      }
    },
    enabled: !!currentBranchId,
    staleTime: 30 * 1000,
    refetchInterval: 30 * 1000,
  });

  const branchDesk = cashierData?.branch || {};
  const teachers = cashierData?.teachers || [];
  const allGroups = cashierData?.all_groups || [];
  const debtors = cashierData?.debtors || [];
  const rosters = cashierData?.rosters || {};
  const summary = cashierData?.summary || {};

  // Auto-select first group if none selected
  const activeGroup = useMemo(() => {
    if (selectedGroupId && rosters[selectedGroupId]) {
      return rosters[selectedGroupId];
    }
    if (allGroups.length > 0) {
      const firstId = allGroups[0].id;
      return rosters[firstId] || allGroups[0];
    }
    return null;
  }, [selectedGroupId, rosters, allGroups]);

  const handleGroupSelect = (groupId) => {
    setSelectedGroupId(groupId);
    setActiveTab('groups');
    setMobileView('roster');
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    if (tab === 'debtors') {
      setMobileView('roster');
    } else {
      setMobileView('groups');
    }
  };

  const handleBackToGroups = () => {
    setActiveTab('groups');
    setMobileView('groups');
  };

  const isGlobalSearching = globalSearch.trim().length > 0;

  const globalSearchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];

    const matches = [];
    const seenKeys = new Set();
    const qDigits = q.replace(/\D/g, '');

    Object.values(rosters || {}).forEach((groupObj) => {
      const studentsList = groupObj?.students || [];
      studentsList.forEach((st) => {
        const key = `${st.student_id}-${st.group_id || groupObj.id}`;
        if (seenKeys.has(key)) return;

        const nameMatch = st.student_name && st.student_name.toLowerCase().includes(q);
        const phoneStr = String(st.student_phone || '');
        const parentPhoneStr = String(st.parent_phone || '');
        const phoneMatch =
          phoneStr.toLowerCase().includes(q) ||
          parentPhoneStr.toLowerCase().includes(q) ||
          (qDigits.length >= 3 && (phoneStr.replace(/\D/g, '').includes(qDigits) || parentPhoneStr.replace(/\D/g, '').includes(qDigits)));
        const groupMatch =
          (st.group_name && st.group_name.toLowerCase().includes(q)) ||
          (groupObj.name && groupObj.name.toLowerCase().includes(q));

        if (nameMatch || phoneMatch || groupMatch) {
          seenKeys.add(key);
          matches.push({
            ...st,
            group_id: st.group_id || groupObj.id,
            group_name: st.group_name || groupObj.name,
            mentor_name: st.mentor_name || groupObj.mentor_name,
          });
        }
      });
    });

    return matches;
  }, [globalSearch, rosters]);

  const handleOpenPayment = (student) => {
    setSelectedStudentForDrawer(student);
  };

  const handleOpenDetails = (student) => {
    setSelectedStudentForDrawer(student);
  };

  const handleOpenRefund = (student) => {
    setSelectedStudentForDrawer(student);
  };

  const handlePaymentSuccess = () => {
    queryClient.invalidateQueries(['cashier-desk', currentBranchId, selectedMonth]);
    setHistoryRefreshKey((prev) => prev + 1);
    refetch();
  };

  return (
    <div
      className={`flex flex-col p-2.5 sm:p-5 space-y-3 sm:space-y-4 max-w-[1700px] mx-auto animate-in fade-in duration-300 ${
        kassaSection === 'history'
          ? 'min-h-[calc(100vh-4rem)]'
          : 'min-h-[calc(100vh-4rem)] lg:h-[calc(100vh-4rem)] lg:overflow-hidden'
      }`}
    >
      
      {/* TOP HEADER & LIVE CASH REGISTER (BranchCashDesk) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 p-3.5 sm:p-5 bg-[var(--bg-panel)]/50 border border-[var(--border-glass)] rounded-2xl shadow-xl backdrop-blur-xl relative overflow-hidden group">
        <div className="flex items-center gap-3 sm:gap-5">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[var(--gold)]/10 border border-[var(--border-glass)] flex items-center justify-center text-[var(--gold)] shrink-0 shadow-lg shadow-[var(--gold)]/5">
            <Wallet size={20} className="sm:w-6 sm:h-6" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base sm:text-2xl font-black text-[var(--text-primary)] tracking-tight">
                Filial Kassasi
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[11px] sm:text-xs font-bold bg-[var(--gold)]/15 text-[var(--gold)] border border-[var(--border-glass)] flex items-center gap-1">
                <Building2 size={11} />
                {currentBranchName || branchDesk.branch_name || "Filial"}
              </span>
              {typeof navigator !== 'undefined' && !navigator.onLine && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-500 border border-amber-500/30 flex items-center gap-1.5 animate-pulse">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  Oflayn
                </span>
              )}
            </div>
            <p className="hidden sm:flex text-[11px] text-[var(--text-muted)] font-medium items-center gap-2 mt-0.5">
              <span className={`inline-block w-2 h-2 rounded-full ${typeof navigator !== 'undefined' && !navigator.onLine ? 'bg-amber-500' : 'bg-emerald-500 animate-pulse'}`} />
              {typeof navigator !== 'undefined' && !navigator.onLine ? "Internet aloqasi yo'q — ma'lumotlar qurilmadagi bazadan ko'rsatilmoqda" : "Kunlik o'quvchi to'lovlarini tezkor qabul qilish va kassa monitoringi"}
            </p>
          </div>
        </div>

        {/* Live Cash Register Metrics */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
          <div className="grid grid-cols-3 sm:flex items-center gap-1.5 sm:gap-3">
            {/* Today Inflow */}
            <div className="px-2.5 py-2 sm:px-3.5 bg-[var(--bg-void)] border border-[var(--border-glass)] rounded-xl flex flex-col justify-center sm:min-w-[130px]">
              <span className="text-[8px] sm:text-[9px] font-black text-[var(--gold)] uppercase tracking-wider flex items-center gap-1 truncate">
                <PlusCircle size={10} className="shrink-0" /> Kirim
              </span>
              <span className="text-xs sm:text-base font-black text-[var(--text-primary)] tabular-nums truncate">
                {formatCurrency(branchDesk.today_income)}
              </span>
              <span className="hidden sm:block text-[9px] text-[var(--text-muted)] mt-0.5">
                Naqd: {formatCurrency(branchDesk.today_cash)}
              </span>
            </div>

            {/* Today Outflow */}
            <div className="px-2.5 py-2 sm:px-3.5 bg-rose-500/5 border border-[var(--border-glass)] rounded-xl flex flex-col justify-center sm:min-w-[110px]">
              <span className="text-[8px] sm:text-[9px] font-black text-rose-500 uppercase tracking-wider flex items-center gap-1 truncate">
                <TrendingDown size={10} className="shrink-0" /> Chiqim
              </span>
              <span className="text-xs sm:text-base font-black text-rose-500 tabular-nums truncate">
                {formatCurrency(branchDesk.today_expense)}
              </span>
              <span className="hidden sm:block text-[9px] text-[var(--text-muted)] mt-0.5">
                Operatsion harajat
              </span>
            </div>

            {/* Cash Drawer Balance */}
            <div className="px-2.5 py-2 sm:px-3.5 bg-emerald-500/5 border border-[var(--border-glass)] rounded-xl flex flex-col justify-center sm:min-w-[120px]">
              <span className="text-[8px] sm:text-[9px] font-black text-emerald-500 uppercase tracking-wider flex items-center gap-1 truncate">
                <DollarSign size={10} className="shrink-0" /> Qoldiq
              </span>
              <span className="text-xs sm:text-base font-black text-emerald-500 tabular-nums truncate">
                {formatCurrency(branchDesk.today_balance)}
              </span>
              <span className="hidden sm:block text-[9px] text-[var(--text-muted)] mt-0.5">
                Net kassa balansi
              </span>
            </div>
          </div>

          {/* Controls: Month Selector & Quick Expense */}
          <div className="flex items-center justify-between sm:justify-end gap-2 lg:ml-2">
            <div className="relative flex-1 sm:flex-none">
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full sm:w-auto px-3 py-2 text-xs font-bold bg-[var(--bg-void)] border border-[var(--border-glass)] rounded-xl text-[var(--text-primary)] focus:outline-none focus:border-[var(--gold)] cursor-pointer"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setIsExpenseModalOpen(true)}
                className="px-3 py-2 bg-rose-500/10 hover:bg-rose-500 text-rose-500 hover:text-white border border-[var(--border-glass)] rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm active:scale-95"
              >
                <TrendingDown size={14} />
                <span>Chiqim</span>
              </button>

              <button
                onClick={() => {
                  refetch();
                  setHistoryRefreshKey((prev) => prev + 1);
                }}
                disabled={isFetching}
                className="p-2 bg-[var(--bg-void)] hover:bg-[var(--border-glass)]/30 border border-[var(--border-glass)] rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors active:scale-95"
                title="Yangilash"
              >
                <RefreshCw size={16} className={isFetching ? "animate-spin text-[var(--gold)]" : ""} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* KASSA BO'LIMLARI SWITCHERI: To'lov qabul qilish | To'lovlar tarixi & Cheklar */}
      <div className="grid grid-cols-2 sm:inline-flex items-center gap-1.5 p-1 rounded-2xl bg-[var(--bg-panel)] border border-[var(--border-glass)] shadow-sm w-full sm:w-fit shrink-0">
        <button
          type="button"
          onClick={() => setKassaSection('desk')}
          className={`flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-black rounded-xl transition-all ${
            kassaSection === 'desk'
              ? 'bg-[var(--gold)] text-white shadow-md shadow-[var(--gold)]/20'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-void)]/60'
          }`}
        >
          <CreditCard size={15} />
          <span>To&apos;lov qabul qilish</span>
        </button>
        <button
          type="button"
          onClick={() => setKassaSection('history')}
          className={`flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-black rounded-xl transition-all ${
            kassaSection === 'history'
              ? 'bg-[var(--gold)] text-white shadow-md shadow-[var(--gold)]/20'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-void)]/60'
          }`}
        >
          <Receipt size={15} />
          <span>To&apos;lovlar tarixi va cheklar</span>
        </button>
      </div>

      {kassaSection === 'history' ? (
        <BranchKassaHistoryPanel
          key={currentBranchId}
          branchId={currentBranchId}
          branchName={currentBranchName || branchDesk.branch_name}
          refreshSignal={historyRefreshKey}
        />
      ) : (
        <>
          {/* ASOSIY QIDIRUV INPUTI: Barcha guruhlardagi o'quvchilarni ismi/telefoni bilan tezkor qidirish */}
      <div className="w-full flex items-center gap-2.5 bg-[var(--bg-panel)] border border-[var(--border-glass)] focus-within:border-[var(--gold)] rounded-2xl px-4 py-2.5 sm:py-3 shadow-lg transition-all">
        <input
          type="text"
          value={globalSearch}
          onChange={(e) => setGlobalSearch(e.target.value)}
          placeholder="O'quvchini ismi yoki telefoni bo'yicha qidirish..."
          className="flex-1 min-w-0 !bg-transparent !border-0 !p-0 !shadow-none text-sm font-bold text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-0"
        />
        <div className="flex items-center gap-2 shrink-0">
          {isGlobalSearching && (
            <>
              <span className="hidden xs:inline-flex px-2 py-0.5 rounded-lg bg-[var(--gold-dim)] border border-[var(--gold)]/30 text-[11px] font-black text-[var(--gold)]">
                {globalSearchResults.length} ta
              </span>
              <button
                type="button"
                onClick={() => setGlobalSearch('')}
                aria-label="Qidiruvni tozalash"
                className="p-1.5 rounded-xl bg-[var(--bg-void)] border border-[var(--border-glass)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--gold)]/40 transition-all"
              >
                <X size={15} />
              </button>
            </>
          )}
          <div className="w-8 h-8 rounded-xl bg-[var(--gold-dim)] border border-[var(--gold)]/25 flex items-center justify-center text-[var(--gold)] pointer-events-none">
            <Search size={16} />
          </div>
        </div>
      </div>

      {/* MAIN WORKFLOW: Qidiruv paytida FAQAT qidiruv natijalari, aks holda responsive drill-down / desktop 2-ustun */}
      {isGlobalSearching ? (
        <div className="flex-1 min-h-[420px] lg:min-h-0 lg:overflow-hidden">
          <GroupRoster
            isSearchMode={true}
            globalSearchQuery={globalSearch.trim()}
            searchResults={globalSearchResults}
            onClearGlobalSearch={() => setGlobalSearch('')}
            activeTab="search"
            selectedGroup={null}
            debtors={debtors}
            onOpenPayment={handleOpenPayment}
            onOpenDetails={handleOpenDetails}
            onOpenRefund={handleOpenRefund}
            formatCurrency={formatCurrency}
          />
        </div>
      ) : (
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-0 lg:overflow-hidden">
          
          {/* COLUMN 1: Teachers & Groups Selector (< lg: faqat guruhlar tanlanayotganda ko'rinadi) */}
          <div className={`${mobileView === 'groups' ? 'block' : 'hidden'} lg:block lg:col-span-4 2xl:col-span-3 lg:h-full lg:overflow-hidden`}>
            <ColumnTeachersGroups
              teachers={teachers}
              allGroups={allGroups}
              debtors={debtors}
              selectedGroupId={activeGroup?.id}
              onSelectGroup={handleGroupSelect}
              activeTab={activeTab}
              onTabChange={handleTabChange}
              formatCurrency={formatCurrency}
            />
          </div>

          {/* COLUMN 2: Streamlined Group Student Roster (< lg: faqat guruh ichiga kirilganda ko'rinadi) */}
          <div className={`${mobileView === 'roster' ? 'block' : 'hidden'} lg:block lg:col-span-8 2xl:col-span-9 lg:h-full lg:overflow-hidden`}>
            <GroupRoster
              activeTab={activeTab}
              selectedGroup={activeGroup}
              debtors={debtors}
              onOpenPayment={handleOpenPayment}
              onOpenDetails={handleOpenDetails}
              onOpenRefund={handleOpenRefund}
              onBackToGroups={handleBackToGroups}
              formatCurrency={formatCurrency}
            />
          </div>
        </div>
      )}
        </>
      )}

      {/* DETAIL & PAYMENT SLIDE-OVER DRAWER */}
      <StudentDetailDrawer
        isOpen={!!selectedStudentForDrawer}
        onClose={() => setSelectedStudentForDrawer(null)}
        student={selectedStudentForDrawer}
        branchId={currentBranchId}
        month={selectedMonth}
        onPaymentSuccess={handlePaymentSuccess}
        formatCurrency={formatCurrency}
      />

      {/* QUICK EXPENSE MODAL */}
      <QuickExpenseModal
        isOpen={isExpenseModalOpen}
        onClose={() => setIsExpenseModalOpen(false)}
        branchId={currentBranchId}
        onExpenseAdded={handlePaymentSuccess}
      />
    </div>
  );
}
