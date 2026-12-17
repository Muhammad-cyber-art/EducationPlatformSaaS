import React, { useEffect, useState, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, UserPlus, UserMinus, X, Search, Loader2,
  PhoneCall, PhoneOff, Calendar, Layers, Clock, ArrowUpRight
} from 'lucide-react';
import api from '../../../tokenUpdater/updater';

const formatEventTime = (isoString) => {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    return d.toLocaleString('uz-UZ', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return isoString;
  }
};

const getInitials = (name) => {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
};

const SkeletonCard = () => (
  <div className="p-3.5 bg-[var(--bg-panel)] border border-[var(--border-glass)] rounded-2xl flex items-center justify-between gap-3 animate-pulse">
    <div className="flex items-center gap-3 w-full">
      <div className="w-10 h-10 rounded-full bg-[var(--border-glass)] shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-3.5 bg-[var(--border-glass)] rounded w-2/3" />
        <div className="h-3 bg-[var(--border-glass)] rounded w-1/2" />
      </div>
    </div>
    <div className="w-9 h-9 rounded-xl bg-[var(--border-glass)] shrink-0" />
  </div>
);

const GrowthStudentsModal = ({ isOpen, onClose, branchId, selection }) => {
  const navigate = useNavigate();
  const [activeMetric, setActiveMetric] = useState(selection?.initialMetric || 'joined');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState({ joined: 0, left: 0, total: 0 });
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  useEffect(() => {
    if (isOpen && selection) {
      setActiveMetric(selection.initialMetric || 'joined');
      setSearchTerm('');
      setDebouncedSearch('');
      setItems([]);
      setPage(1);
      setHasNext(false);
      setError(null);
    }
  }, [isOpen, selection]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [searchTerm, isOpen]);

  const fetchStudents = useCallback(async (pageNum, metric, search, append = false) => {
    if (!isOpen || !selection) return;
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      setLoading(true);
      setError(null);

      const params = {
        period_type: selection.periodType,
        metric,
        page: pageNum,
        page_size: 20,
      };
      if (branchId) params.branch_id = branchId;
      if (selection.periodType === 'range') {
        params.start_date = selection.startDate;
        params.end_date = selection.endDate;
      } else {
        params.period = selection.period;
      }
      if (search) params.search = search;

      const res = await api.get('/groups/students/growth_students/', {
        params,
        signal: controller.signal,
      });
      const payload = res.data || {};
      const nextRows = payload.results || [];
      setItems((prev) => (append ? [...prev, ...nextRows] : nextRows));
      setCounts({
        joined: payload.joined_count ?? 0,
        left: payload.left_count ?? 0,
        total: payload.count ?? nextRows.length,
      });
      setHasNext(Boolean(payload.has_next));
    } catch (err) {
      if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return;
      setError("Ma'lumotlarni yuklashda xatolik yuz berdi.");
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, [isOpen, selection, branchId]);

  useEffect(() => {
    if (!isOpen || !selection) return;
    setPage(1);
    fetchStudents(1, activeMetric, debouncedSearch, false);
    return () => {
      abortRef.current?.abort();
    };
  }, [isOpen, selection, activeMetric, debouncedSearch, fetchStudents]);

  const handleScroll = (e) => {
    const { scrollTop, clientHeight, scrollHeight } = e.target;
    if (scrollHeight - scrollTop <= clientHeight * 1.2 && !loading && hasNext) {
      const nextPage = page + 1;
      setPage(nextPage);
      fetchStudents(nextPage, activeMetric, debouncedSearch, true);
    }
  };

  if (!isOpen || !selection) return null;

  const isJoined = activeMetric === 'joined';

  return createPortal(
    <div
      className="fixed inset-0 z-[99999] flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 16 }}
        transition={{ type: 'spring', bounce: 0, duration: 0.35 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-[var(--bg-panel)] border border-[var(--border-glass)] shadow-2xl rounded-3xl w-full max-w-2xl max-h-[86vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="p-4 sm:px-6 sm:py-5 border-b border-[var(--border-glass)] flex justify-between items-center relative overflow-hidden">
          <div
            className={`absolute top-0 right-0 w-64 h-64 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none ${
              isJoined ? 'bg-emerald-500/10' : 'bg-rose-500/10'
            }`}
          />

          <div className="flex items-center gap-3 relative z-10 min-w-0">
            <div
              className={`p-2.5 rounded-xl border ${
                isJoined
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500'
                  : 'bg-rose-500/10 border-rose-500/20 text-rose-500'
              }`}
            >
              {isJoined ? <UserPlus size={20} /> : <UserMinus size={20} />}
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-black tracking-tight text-[var(--text-primary)] truncate">
                O'quvchilar Ro'yxati
              </h3>
              <p className="text-[11px] font-bold text-[var(--gold)] uppercase tracking-widest flex items-center gap-1.5 mt-0.5 truncate">
                <Calendar size={11} /> {selection.label}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="relative z-10 p-2 text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 rounded-xl transition-all"
            title="Yopish"
          >
            <X size={20} />
          </button>
        </div>

        {/* Metric Tabs + Search */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-[var(--border-glass)] bg-[var(--bg-void)]/30 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setActiveMetric('joined')}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-black uppercase tracking-wider transition-all ${
                isJoined
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400 shadow-sm'
                  : 'bg-[var(--bg-panel)] border-[var(--border-glass)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <UserPlus size={14} />
              <span>Kelganlar</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[11px] tabular-nums">
                {counts.joined}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveMetric('left')}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-black uppercase tracking-wider transition-all ${
                !isJoined
                  ? 'bg-rose-500/15 border-rose-500/40 text-rose-400 shadow-sm'
                  : 'bg-[var(--bg-panel)] border-[var(--border-glass)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <UserMinus size={14} />
              <span>Ketganlar</span>
              <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400 text-[11px] tabular-nums">
                {counts.left}
              </span>
            </button>
          </div>

          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[var(--text-muted)] group-focus-within:text-[var(--gold)] transition-colors">
              <Search size={16} />
            </div>
            <input
              type="text"
              placeholder="Ism, telefon yoki guruh bo'yicha qidirish..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-[var(--bg-panel)] border border-[var(--border-glass)] focus:border-[var(--gold)]/50 rounded-xl py-2.5 pl-10 pr-9 text-xs sm:text-sm font-semibold text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-all"
            />
            <AnimatePresence>
              {searchTerm && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-[var(--text-muted)] hover:text-rose-500"
                >
                  <X size={15} />
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* List */}
        <div
          className="p-4 sm:px-6 sm:py-5 flex-1 overflow-y-auto custom-scrollbar bg-[var(--bg-void)]/20 space-y-2.5"
          onScroll={handleScroll}
        >
          {error ? (
            <div className="py-12 text-center space-y-3">
              <p className="text-sm font-bold text-rose-400">{error}</p>
              <button
                type="button"
                onClick={() => fetchStudents(1, activeMetric, debouncedSearch, false)}
                className="px-4 py-2 rounded-xl bg-[var(--bg-panel)] border border-[var(--border-glass)] text-xs font-bold text-[var(--gold)] hover:border-[var(--gold)]/40"
              >
                Qayta urinish
              </button>
            </div>
          ) : loading && items.length === 0 ? (
            <div className="grid grid-cols-1 gap-2.5">
              {[...Array(5)].map((_, idx) => <SkeletonCard key={idx} />)}
            </div>
          ) : items.length === 0 ? (
            <div className="py-14 text-center flex flex-col items-center justify-center gap-2 opacity-70">
              <div className="w-14 h-14 rounded-2xl bg-[var(--bg-panel)] border border-[var(--border-glass)] flex items-center justify-center text-[var(--text-muted)]">
                <Users size={24} />
              </div>
              <p className="text-sm font-bold text-[var(--text-primary)]">
                {debouncedSearch ? "Qidiruv bo'yicha o'quvchi topilmadi" : "Ushbu davrda o'quvchilar yo'q"}
              </p>
            </div>
          ) : (
            <>
              {items.map((st, idx) => {
                const canNavigate = !st.is_archived && branchId;
                return (
                  <div
                    key={`${st.is_archived ? 'arch' : 'st'}-${st.id}-${idx}`}
                    onClick={() => {
                      if (canNavigate) {
                        onClose();
                        navigate(`/super_admin/branch/${branchId}/all_students/${st.id}`);
                      }
                    }}
                    className={`p-3.5 rounded-2xl bg-[var(--bg-panel)] border border-[var(--border-glass)] flex items-center justify-between gap-3 relative overflow-hidden transition-all ${
                      canNavigate
                        ? 'cursor-pointer hover:border-emerald-500/40 hover:bg-emerald-500/[0.03]'
                        : 'hover:border-rose-500/30'
                    }`}
                  >
                    <div
                      className={`absolute left-0 top-0 bottom-0 w-1 ${
                        isJoined ? 'bg-emerald-500' : st.is_waiting_hall ? 'bg-amber-500' : 'bg-rose-500'
                      }`}
                    />

                    <div className="flex items-center gap-3 pl-2 min-w-0 flex-1">
                      <div
                        className={`w-10 h-10 rounded-full border flex items-center justify-center font-bold text-xs shrink-0 ${
                          isJoined
                            ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'
                            : 'bg-rose-500/10 border-rose-500/25 text-rose-400'
                        }`}
                      >
                        {getInitials(st.full_name)}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-bold text-[var(--text-primary)] truncate">
                            {st.full_name}
                          </h4>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider border ${
                              isJoined
                                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                                : st.is_waiting_hall
                                  ? 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                                  : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                            }`}
                          >
                            {st.status_label}
                          </span>
                          {canNavigate && (
                            <ArrowUpRight size={13} className="text-[var(--text-muted)]" />
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] text-[var(--text-muted)] font-semibold">
                          <span className="inline-flex items-center gap-1 truncate max-w-[200px]">
                            <Layers size={11} className="text-[var(--gold)] shrink-0" />
                            <span className="truncate">{st.group_name}</span>
                          </span>
                          {st.event_date && (
                            <span className="inline-flex items-center gap-1">
                              <Clock size={11} className="shrink-0" />
                              {formatEventTime(st.event_date)}
                            </span>
                          )}
                        </div>

                        {st.reason && (
                          <p className="mt-1 text-[11px] text-rose-300/80 italic truncate" title={st.reason}>
                            Sabab: {st.reason}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      {st.phone ? (
                        <>
                          <a
                            href={`tel:${st.phone}`}
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center justify-center w-9 h-9 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 hover:bg-blue-500 hover:text-white transition-all"
                            title="Qo'ng'iroq qilish"
                          >
                            <PhoneCall size={16} />
                          </a>
                          <span className="text-[10px] font-mono font-bold text-[var(--text-secondary)]">
                            {st.phone}
                          </span>
                        </>
                      ) : (
                        <div
                          className="w-9 h-9 rounded-xl bg-[var(--bg-void)] border border-[var(--border-glass)] flex items-center justify-center text-[var(--text-muted)]/40"
                          title="Raqam kiritilmagan"
                        >
                          <PhoneOff size={15} />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {loading && (
                <div className="py-3 flex justify-center">
                  <Loader2 size={18} className="animate-spin text-[var(--gold)]" />
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 sm:px-6 border-t border-[var(--border-glass)] flex justify-between items-center bg-[var(--bg-panel)]">
          <p className="text-xs font-bold uppercase tracking-widest text-[var(--text-muted)]">
            Ko'rsatilmoqda: <span className="text-[var(--text-primary)]">{items.length}</span> / {counts.total}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[var(--bg-void)] border border-[var(--border-glass)] text-xs font-bold uppercase tracking-widest text-[var(--text-primary)] hover:border-[var(--gold)]/40 transition-all"
          >
            Yopish
          </button>
        </div>
      </motion.div>
    </div>,
    document.body
  );
};

export default GrowthStudentsModal;
