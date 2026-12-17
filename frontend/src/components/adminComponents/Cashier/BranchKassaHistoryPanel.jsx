import React, { useEffect } from "react";
import { Building2, Receipt, ShieldCheck } from "lucide-react";
import { useKassa } from "../../SuperAdmin/Finance/Kassa/useKassa";
import KassaFilters from "../../SuperAdmin/Finance/Kassa/KassaFilters";
import KassaContent from "../../SuperAdmin/Finance/Kassa/KassaContent";
import DetailModal from "../../SuperAdmin/Finance/Kassa/DetailModal";

export default function BranchKassaHistoryPanel({
  branchId,
  branchName,
  refreshSignal = 0,
}) {
  const {
    payments,
    withdrawals,
    loading,
    loadingMore,
    hasMorePayments,
    hasMoreWithdrawals,
    loadMore,
    groups,
    loadingGroups,
    selectedPayment,
    setSelectedPayment,
    showDetailModal,
    setShowDetailModal,
    activeTab,
    setActiveTab,
    filters,
    setFilters,
    clearFilters,
    setToday,
    fetchKassaData,
  } = useKassa({ fixedBranchId: branchId, isBranchScoped: true });

  useEffect(() => {
    if (refreshSignal > 0) {
      fetchKassaData();
    }
  }, [refreshSignal, fetchKassaData]);

  const openDetail = (payment) => {
    setSelectedPayment(payment);
    setShowDetailModal(true);
  };

  const closeDetail = () => {
    setShowDetailModal(false);
    setSelectedPayment(null);
  };

  return (
    <div className="space-y-4 pb-8 animate-in fade-in duration-200">

      <KassaFilters
        filters={filters}
        setFilters={setFilters}
        branches={[]}
        groups={groups}
        loadingGroups={loadingGroups}
        clearFilters={clearFilters}
        setToday={setToday}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        paymentsCount={payments.length}
        withdrawalsCount={withdrawals.length}
        isBranchScoped={true}
      />

      <KassaContent
        activeTab={activeTab}
        payments={payments}
        withdrawals={withdrawals}
        loading={loading}
        loadingMore={loadingMore}
        hasMorePayments={hasMorePayments}
        hasMoreWithdrawals={hasMoreWithdrawals}
        loadMore={loadMore}
        isSuperAdmin={false}
        onVerify={() => { }}
        onDetail={openDetail}
      />

      <DetailModal
        show={showDetailModal}
        payment={selectedPayment}
        onClose={closeDetail}
        onVerify={() => { }}
        isSuperAdmin={false}
      />
    </div>
  );
}
