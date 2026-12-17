import React, { useState, useRef, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { Users, Check, RotateCw, Search, Lock, Plus, Info, CheckCircle2, Trash2, X, UserMinus, Loader2, ChevronLeft, ChevronRight, MoreVertical } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import api from "../../../tokenUpdater/updater";
import toast from "react-hot-toast";
import GroupsStudent from "../GrupsStudent";
import AddSpecialLessonModal from "./AddSpecialLessonModal";
import { isGroupLessonDate } from "../../../utils/scheduleUtils";

const MONTH_NAMES = [
  'Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun',
  'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'
];


const AttendanceSection = ({
  group_id,
  groupinfo,
  groupStudents,
  filteredStudents,
  selectedDate,
  availableDates,
  attendanceData,
  isAttendanceConfirmed,
  canEditAttendance,
  isGroupLogicActive,
  isEditing,
  studentSearch,
  branchID,
  markedStudents,
  mergedAttendanceForDate,
  uiDispatch,
  handleConfirmAttendance,
  handleLocalAttendanceChange,
  refetchAttends,
  queryClient,
  canTakeAttendance,
  selectedMonth,
  selectedYear,
  isCurrentMonth,
  onPrevMonth,
  onNextMonth,
  onGoToCurrentMonth
}) => {
  const [isSpecialLessonModalOpen, setIsSpecialLessonModalOpen] = useState(false);
  const [loadingAction, setLoadingAction] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const mobileMenuRef = useRef(null);
  const menuButtonRef = useRef(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });

  // Track menu button position when menu opens (clamped inside viewport)
  useEffect(() => {
    if (isMobileMenuOpen && menuButtonRef.current) {
      const rect = menuButtonRef.current.getBoundingClientRect();
      const menuWidth = Math.min(224, window.innerWidth - 16);
      const clampedLeft = Math.max(8, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8));
      setMenuPosition({
        top: rect.bottom + 8,
        left: clampedLeft
      });
    }
  }, [isMobileMenuOpen]);

  // Use groupinfo's built-in special and canceled dates
  const specialDates = groupinfo?.special_lesson_dates || [];
  const canceledDates = groupinfo?.canceled_lesson_dates || [];

  const isSpecialDay = specialDates.includes(selectedDate);
  const isCanceledDay = canceledDates.includes(selectedDate);

  // Scheduling and permission/edit-window dates are separate concerns.
  const isLessonDay = useMemo(() => {
    return isGroupLessonDate(selectedDate, groupinfo);
  }, [selectedDate, groupinfo]);

  // Close mobile menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(event.target) &&
          menuButtonRef.current && !menuButtonRef.current.contains(event.target)) {
        setIsMobileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [mobileMenuRef, menuButtonRef]);

  const manageableStudents = filteredStudents.filter(student => student.is_current_member !== false);
  const manageableIds = new Set(manageableStudents.map(student => Number(student.id)));
  const markedCount = Object.keys(markedStudents || {}).filter(id => manageableIds.has(Number(id))).length;

  const handleCancelLesson = async () => {
    if (!confirm(`${selectedDate} sanasini dars kuni sifatida bekor qilmoqchimisiz?`)) return;
    setLoadingAction(true);
    try {
      await api.post(`/groups/groups/${group_id}/cancel-lesson/`, { date: selectedDate });
      toast.success("Dars kuni bekor qilindi");
      queryClient.invalidateQueries(['group-detail', group_id]);
      queryClient.invalidateQueries(['group-lesson-dates', group_id]);
      refetchAttends();
    } catch (error) {
      toast.error(error.response?.data?.error || "Xatolik yuz berdi");
    } finally {
      setLoadingAction(false);
    }
  };

  const handleReactivateLesson = async () => {
    if (!confirm(`${selectedDate} sanasini dars kuni sifatida qayta faollashtirmoqchimisiz?`)) return;
    setLoadingAction(true);
    try {
      await api.post(`/groups/groups/${group_id}/reactivate-lesson/`, { date: selectedDate });
      toast.success("Dars kuni qayta faollashtirildi");
      queryClient.invalidateQueries(['group-detail', group_id]);
      queryClient.invalidateQueries(['group-lesson-dates', group_id]);
      refetchAttends();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Xatolik yuz berdi");
    } finally {
      setLoadingAction(false);
    }
  };

  const handleBulkAction = async (actionType) => {
    if (!markedCount) return;
    
    const isArchive = actionType === 'archive';
    const actionName = isArchive ? "tizimdan butunlay o'chirib (arxivlab)" : "guruhdan chiqarib";
    const confirmed = window.confirm(`${markedCount} ta o'quvchini ${actionName} yubormoqchimisiz?`);
    if (!confirmed) return;
    
    const toastId = toast.loading("Amal bajarilmoqda...");
    try {
      const studentIds = Object.keys(markedStudents).map(id => Number(id)).filter(id => manageableIds.has(id));
      const endpoint = isArchive ? 'bulk-archive' : 'bulk-unenroll';
      
      await api.post(`/groups/groups/${group_id}/${endpoint}/`, { student_ids: studentIds });
      
      toast.success(`${markedCount} ta o'quvchi muvaffaqiyatli ${isArchive ? 'arxivlandi' : 'chiqarildi'}`, { id: toastId });
      uiDispatch({ type: "CLEAR_MARKS" });
      
      queryClient.invalidateQueries(['group-detail', group_id]);
      queryClient.invalidateQueries(['group-students', group_id]);
      refetchAttends();
    } catch (err) {
      toast.error(err.response?.data?.error || "Xatolik yuz berdi", { id: toastId });
    }
  };

  return (
    <div className="lux-card-static !rounded-lg md:!rounded-[28px] !p-0 pb-8 sm:pb-10 shadow-xl relative min-w-0 max-w-full overflow-hidden">
      {/* BULK ACTION BAR - Floating Premium UI */}
      {markedCount > 0 && typeof document !== 'undefined' && createPortal(
        <div className="fixed bottom-24 md:bottom-8 left-1/2 -translate-x-1/2 z-[9999] animate-in fade-in zoom-in slide-in-from-bottom-10 duration-500 w-[calc(100vw-24px)] max-w-[800px] sm:w-auto">
          <div 
            className="bg-[var(--bg-panel)] border-2 border-[var(--gold)] rounded-2xl p-2 sm:p-4 flex flex-col sm:flex-row items-center gap-3 sm:gap-6"
            style={{ boxShadow: '0 25px 50px var(--shadow-color), var(--gold-glow)' }}
          >
            
            {/* Left Info Section */}
            <div className="flex items-center gap-4 px-4 py-2 sm:border-r border-[var(--border-glass)] sm:pr-6">
              <div className="w-10 h-10 rounded-xl bg-[var(--gold)] flex items-center justify-center text-[#ffffff] font-black text-lg shadow-[0_0_15px_rgba(184,134,11,0.3)]">
                {markedCount}
              </div>
              <div className="text-left">
                <p className="text-[10px] font-black text-[var(--gold)] uppercase tracking-widest leading-none mb-1">Tanlangan</p>
                <p className="text-[12px] font-bold text-[var(--text-primary)] whitespace-nowrap">O'quvchilar ro'yxati</p>
              </div>
            </div>

            {/* Actions Section */}
            <div className="flex items-center gap-2 w-full sm:w-auto px-2 pb-2 sm:pb-0">
              <button
                onClick={() => handleBulkAction('unenroll')}
                className="flex-1 sm:flex-none h-11 px-5 rounded-xl bg-[var(--bg-void)] text-[var(--text-primary)] border border-[var(--border-glass)] font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 hover:border-[var(--gold)]/50 transition-all active:scale-95 group"
              >
                <UserMinus size={14} className="text-amber-500" /> 
                <span className="hidden xs:inline">Guruhdan Chiqarish</span>
                <span className="xs:hidden">Chiqarish</span>
              </button>

              <button
                onClick={() => handleBulkAction('archive')}
                className="flex-1 sm:flex-none h-11 px-5 rounded-xl bg-red-500/10 text-red-500 border border-red-500/20 font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-red-500 hover:text-white transition-all shadow-lg active:scale-95 group"
              >
                <Trash2 size={14} className="group-hover:rotate-12 transition-transform" /> 
                <span className="hidden xs:inline">Tizimdan O'chirish</span>
                <span className="xs:hidden">O'chirish</span>
              </button>

              {/* Close Button Integrated */}
              <div className="w-[1px] h-8 bg-[var(--border-glass)] mx-1 hidden sm:block"></div>
              
              <button
                onClick={() => uiDispatch({ type: "CLEAR_MARKS" })}
                className="w-11 h-11 shrink-0 rounded-xl bg-[var(--bg-void)] text-[var(--text-secondary)] border border-[var(--border-glass)] flex items-center justify-center hover:text-[var(--text-primary)] hover:border-[var(--gold)]/50 transition-all active:scale-95"
                title="Yopish"
              >
                <X size={18} />
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Special Day Banner */}
      {isSpecialDay && !isCanceledDay && (
        <div className="bg-emerald-500/10 border-b border-emerald-500/20 px-4 sm:px-6 py-3 flex items-center justify-between gap-2 animate-in slide-in-from-top duration-300">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-500">
              <Info size={16} />
            </div>
            <div>
              <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">
                Maxsus dars kuni
              </p>
              <p className="text-xs font-bold text-emerald-400/80">
                {selectedDate} sanasiga qo'shimcha dars kuni belgilangan
              </p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/30">
            <CheckCircle2 size={12} className="text-emerald-500" />
            <span className="text-[8px] font-black text-emerald-500 uppercase tracking-widest">Faol</span>
          </div>
        </div>
      )}

      {/* Canceled Day Banner */}
      {isCanceledDay && (
        <div className="bg-rose-500/10 border-b border-rose-500/20 px-4 sm:px-6 py-3 flex items-center justify-between gap-2 animate-in slide-in-from-top duration-300">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-rose-500/20 flex items-center justify-center text-rose-500">
              <X size={16} />
            </div>
            <div>
              <p className="text-[10px] font-black text-rose-500 uppercase tracking-widest">
                Bekor qilingan dars kuni
              </p>
              <p className="text-xs font-bold text-rose-400/80">
                {selectedDate} sanasidagi dars bekor qilingan
              </p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-500/30">
            <X size={12} className="text-rose-500" />
            <span className="text-[8px] font-black text-rose-500 uppercase tracking-widest">Bekor</span>
          </div>
        </div>
      )}

      <div className="p-3 sm:p-4 flex items-center justify-between gap-2 sm:gap-3 min-w-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[var(--bg-void)] border border-[var(--border-glass)] flex items-center justify-center text-[var(--gold)] shadow-inner shrink-0">
            <Users size={14} className="sm:size-[18px]" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm sm:text-lg font-bold text-[var(--text-primary)] capitalize tracking-tight flex items-center gap-1 sm:gap-2 flex-wrap">
              <span>Davomat</span>
              {!isLessonDay ? (
                <span className="px-1.5 sm:px-2 py-0.5 rounded-full bg-zinc-500/10 border border-zinc-500/20 text-[var(--text-muted)] text-[7px] sm:text-[8px] font-black tracking-widest flex items-center gap-1 shrink-0">
                  DARS YO'Q
                </span>
              ) : isCanceledDay ? (
                <span className="px-1.5 sm:px-2 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-500 text-[7px] sm:text-[8px] font-black tracking-widest flex items-center gap-1 shrink-0">
                  BEKOR QILINGAN
                </span>
              ) : isAttendanceConfirmed ? (
                <span className="px-1.5 sm:px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-[7px] sm:text-[8px] font-black tracking-widest flex items-center gap-1 shadow-[0_0_10px_rgba(16,185,129,0.1)] shrink-0">
                  <Check size={9} strokeWidth={3} /> TAYYOR
                </span>
              ) : (
                <span className="px-1.5 sm:px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-500 text-[7px] sm:text-[8px] font-black tracking-widest flex items-center gap-1 shrink-0">
                  OLINMAGAN
                </span>
              )}
            </h3>
            <p className="text-[9px] sm:text-[10px] font-bold text-[var(--text-muted)] capitalize tracking-wider font-sans mt-0.5 truncate">
              Sana: <span className="text-[var(--gold)]">{selectedDate}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-1.5 sm:gap-2 shrink-0 ml-auto">
          {/* Desktop buttons (xl and up) */}
          <div className="hidden xl:flex flex-wrap items-center justify-end gap-2">
            {canTakeAttendance && (
              <button
                onClick={() => setIsSpecialLessonModalOpen(true)}
                className="flex items-center justify-center px-3.5 h-10 border border-[var(--gold)]/30 text-[var(--gold)] rounded-xl font-black text-[10px] uppercase tracking-wider transition-all hover:bg-[var(--gold)]/10 active:scale-95 shadow-lg bg-[var(--bg-panel)] whitespace-nowrap"
                title="Dars qo'shish"
              >
                <Plus size={16} /> <span className="ml-1.5">Dars qo'shish</span>
              </button>
            )}

            {canTakeAttendance && isLessonDay && !isCanceledDay && (
              <button
                onClick={handleCancelLesson}
                disabled={loadingAction}
                className="flex items-center justify-center px-3.5 h-10 border border-rose-500/30 text-rose-500 rounded-xl font-black text-[10px] uppercase tracking-wider transition-all hover:bg-rose-500/10 active:scale-95 shadow-lg bg-[var(--bg-panel)] disabled:opacity-50 whitespace-nowrap"
                title="Darsni bekor qilish"
              >
                {loadingAction ? <Loader2 size={16} className="animate-spin" /> : <X size={16} />} <span className="ml-1.5">Bekor qilish</span>
              </button>
            )}

            {canTakeAttendance && isCanceledDay && (
              <button
                onClick={handleReactivateLesson}
                disabled={loadingAction}
                className="flex items-center justify-center px-3.5 h-10 border border-emerald-500/30 text-emerald-500 rounded-xl font-black text-[10px] uppercase tracking-wider transition-all hover:bg-emerald-500/10 active:scale-95 shadow-lg bg-[var(--bg-panel)] disabled:opacity-50 whitespace-nowrap"
                title="Darsni qayta faollashtirish"
              >
                {loadingAction ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} <span className="ml-1.5">Faollashtirish</span>
              </button>
            )}

            <button
              onClick={() => {
                queryClient.refetchQueries(['group-detail', group_id]);
                queryClient.refetchQueries(['group-students', group_id]);
                refetchAttends();
                queryClient.refetchQueries(['homeworks', group_id]);
                queryClient.refetchQueries(['mock-tests', group_id]);
              }}
              className="flex items-center justify-center w-10 h-10 rounded-xl bg-[var(--bg-panel)] border border-[var(--border-glass)] text-[var(--text-secondary)] hover:text-[var(--gold)] hover:border-[var(--gold)]/30 transition-all shadow-lg active:scale-95 shrink-0"
              title="Yangilash"
            >
              <RotateCw size={16} />
            </button>
          </div>
          
          {/* Mobile & Tablet buttons (< xl) - show confirm and 3 dots */}
          <div className="flex xl:hidden items-center justify-end gap-1.5 shrink-0">
            {canTakeAttendance && (
              <button
                type="button"
                onClick={() => handleConfirmAttendance(isLessonDay)}
                disabled={!canEditAttendance || !isLessonDay || isCanceledDay || loadingAction}
                className="flex items-center justify-center !px-2.5 sm:!px-4 !py-0 h-8 sm:h-10 bg-[var(--gold)] text-white !rounded-lg sm:!rounded-xl font-black text-[10px] uppercase tracking-wider transition-all hover:opacity-90 active:scale-95 shadow-[var(--gold-glow)] shrink-0 disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none whitespace-nowrap"
                title={!isLessonDay || isCanceledDay ? 'Bu sanada dars yo‘q — davomat olinmaydi' : isAttendanceConfirmed ? "Davomatni saqlash" : "Davomatni tasdiqlash"}
              >
                <Check size={13} strokeWidth={3} className="shrink-0" />
                <span className="ml-1">{isAttendanceConfirmed ? "Saqlash" : "Tasdiqlash"}</span>
              </button>
            )}
            
            {/* 3-dot menu for mobile & tablet */}
            <button
              type="button"
              ref={menuButtonRef}
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 !p-0 !rounded-lg sm:!rounded-xl bg-[var(--bg-panel)] border border-[var(--border-glass)] text-[var(--text-secondary)] hover:text-[var(--gold)] hover:border-[var(--gold)]/30 transition-all shadow-md active:scale-95 shrink-0"
              title="Boshqa amallar"
            >
              <MoreVertical size={15} className="shrink-0" />
            </button>
          </div>
          
          {/* Desktop confirm button (xl and up) */}
          {canTakeAttendance && (
            <button
              onClick={() => handleConfirmAttendance(isLessonDay)}
              disabled={!canEditAttendance || !isLessonDay || isCanceledDay || loadingAction}
              className="hidden xl:flex items-center justify-center px-5 h-10 bg-[var(--gold)] text-white rounded-xl font-black text-[10px] uppercase tracking-widest transition-all hover:opacity-90 active:scale-95 shadow-[var(--gold-glow)] disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none whitespace-nowrap shrink-0"
              title={!isLessonDay || isCanceledDay ? 'Bu sanada dars yo‘q — davomat olinmaydi' : isAttendanceConfirmed ? "Davomatni saqlash" : "Davomatni tasdiqlash"}
            >
              <Check size={18} strokeWidth={3} /> <span className="ml-2">{isAttendanceConfirmed ? "Saqlash" : "Tasdiqlash"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile & Tablet Menu Portal */}
      {isMobileMenuOpen && typeof document !== 'undefined' && createPortal(
        <div 
          ref={mobileMenuRef}
          className="fixed w-56 max-w-[calc(100vw-16px)] bg-[var(--bg-panel)] border border-[var(--border-glass)] rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 origin-top-right z-[9999] p-0"
          style={{ 
            top: `${menuPosition.top}px`, 
            left: `${menuPosition.left}px` 
          }}
        >
          {canTakeAttendance && (
            <button
              onClick={() => {
                setIsSpecialLessonModalOpen(true);
                setIsMobileMenuOpen(false);
              }}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-[var(--gold)]/5 text-[var(--text-primary)] text-[10px] font-black capitalize tracking-widest transition-all border-b border-[var(--border-glass)]/40"
            >
              <Plus size={14} className="text-[var(--gold)]" /> Dars qo'shish
            </button>
          )}
          
          {canTakeAttendance && isLessonDay && !isCanceledDay && (
            <button
              onClick={() => {
                handleCancelLesson();
                setIsMobileMenuOpen(false);
              }}
              disabled={loadingAction}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-rose-500/10 text-rose-500 text-[10px] font-black capitalize tracking-widest transition-all border-b border-[var(--border-glass)]/40 disabled:opacity-50"
            >
              {loadingAction ? <Loader2 size={14} className="animate-spin" /> : <X size={14} className="text-rose-500" />} Darsni bekor qilish
            </button>
          )}
          
          {canTakeAttendance && isCanceledDay && (
            <button
              onClick={() => {
                handleReactivateLesson();
                setIsMobileMenuOpen(false);
              }}
              disabled={loadingAction}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-emerald-500/10 text-emerald-500 text-[10px] font-black capitalize tracking-widest transition-all border-b border-[var(--border-glass)]/40 disabled:opacity-50"
            >
              {loadingAction ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} className="text-emerald-500" />} Qayta faollashtirish
            </button>
          )}
          
          <button
            onClick={() => {
              queryClient.refetchQueries(['group-detail', group_id]);
              queryClient.refetchQueries(['group-students', group_id]);
              refetchAttends();
              queryClient.refetchQueries(['homeworks', group_id]);
              queryClient.refetchQueries(['mock-tests', group_id]);
              setIsMobileMenuOpen(false);
            }}
            className="w-full flex items-center gap-3 px-4 py-3 hover:bg-[var(--gold)]/5 text-[var(--text-primary)] text-[10px] font-black capitalize tracking-widest transition-all"
          >
            <RotateCw size={14} className="text-[var(--gold)]" /> Yangilash
          </button>
        </div>,
        document.body
      )}

      {!isGroupLogicActive && !isEditing && (
        <div className="mx-3 sm:mx-6 mt-2 mb-2 p-3.5 sm:p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-3 sm:gap-4 animate-in fade-in slide-in-from-top-2 duration-500">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-500">
            <Lock size={20} />
          </div>
          <div>
            <p className="text-[10px] font-black text-amber-500 capitalize tracking-widest">Guruh kutilmoqda</p>
            <p className="text-[9px] text-amber-500/70 font-bold capitalize tracking-wider mt-0.5">
              Guruh boshlanish sanasi ({groupinfo.start_date || '---'}) yetib kelmaguncha davomat va boshqa logikalar cheklangan.
            </p>
          </div>
        </div>
      )}

      {!isLessonDay && isGroupLogicActive && (
        <div className="mx-3 sm:mx-6 mt-2 mb-2 p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center gap-3 animate-in fade-in duration-300">
          <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center text-blue-400 shrink-0">
            <Info size={16} />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-black text-blue-400 uppercase tracking-wider">Dars kuni emas ({selectedDate})</p>
            <p className="text-[9px] text-blue-300/80 font-medium mt-0.5">
              Ushbu sana guruh dars jadvaliga kirmaydi. Davomat tugmalari faqat dars kunlarida faol bo'ladi.
            </p>
          </div>
        </div>
      )}

      {/* SEARCH AND MONTH NAVIGATION PROTOCOL */}
      <div className="px-4 sm:px-6 py-2 border-b border-[var(--border-glass)]/10 bg-[var(--bg-void)]/30 shadow-inner flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* SEARCH PROTOCOL */}
        <div className="relative group w-full md:w-1/3 md:max-w-[280px]">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[var(--gold)] transition-colors">
            <Search size={14} />
          </div>
          <input
            type="text"
            placeholder="O'quvchi qidirish..."
            className="lux-input !py-2 !pl-10 !pr-4 !bg-[var(--bg-void)]/30 !border-[var(--border-glass)] !text-[10px] w-full"
            value={studentSearch}
            onChange={(e) => uiDispatch({ type: "SET_FIELD", field: "studentSearch", value: e.target.value })}
          />
        </div>

        {/* MONTH NAVIGATION */}
        <div className="flex items-center justify-between md:justify-end gap-3 w-full md:w-auto">
          <button
            onClick={onPrevMonth}
            className="flex items-center justify-center w-8 h-8 rounded-lg bg-[var(--bg-panel)] border border-[var(--border-glass)] text-[var(--text-secondary)] hover:text-[var(--gold)] hover:border-[var(--gold)]/30 transition-all active:scale-95 shrink-0"
            title="O'tgan oy"
          >
            <ChevronLeft size={16} />
          </button>

          <div className="flex items-center gap-2 justify-center flex-1 md:flex-none md:px-4">
            <h4 className="text-sm font-black text-[var(--text-primary)] tracking-tight whitespace-nowrap">
              {MONTH_NAMES[selectedMonth - 1]} {selectedYear}
            </h4>
            {!isCurrentMonth && (
              <span className="px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-500 text-[7px] font-black uppercase tracking-widest flex items-center gap-1">
                <Lock size={8} /> Arxiv
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isCurrentMonth && (
              <button
                onClick={onGoToCurrentMonth}
                className="h-8 px-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-[8px] font-black uppercase tracking-widest hover:bg-emerald-500/20 transition-all active:scale-95"
                title="Joriy oyga qaytish"
              >
                Bugun
              </button>
            )}
            <button
              onClick={onNextMonth}
              disabled={isCurrentMonth}
              className="flex items-center justify-center w-8 h-8 rounded-lg bg-[var(--bg-panel)] border border-[var(--border-glass)] text-[var(--text-secondary)] hover:text-[var(--gold)] hover:border-[var(--gold)]/30 transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
              title="Keyingi oy"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* DATE PROTOCOLS */}
      <div className="px-4 sm:px-6 py-2 border-b border-[var(--border-glass)] flex gap-2 overflow-x-auto scrollbar-hide bg-[var(--bg-void)]/10">
        {availableDates.map((date) => (
          <button
            key={date}
            onClick={() => uiDispatch({ type: "SET_FIELD", field: "selectedDate", value: date })}
            className={`flex flex-col items-center justify-center px-3 py-1.5 rounded-lg transition-all border whitespace-nowrap min-w-[55px] sm:min-w-[65px]
             ${selectedDate === date
                ? "bg-[var(--gold)] text-white border-transparent shadow-[var(--gold-glow)] scale-105"
                : "bg-[var(--bg-void)]/40 text-[var(--text-secondary)] border-[var(--border-glass)] hover:border-[var(--gold)]/20"}`}
          >
            <span className="text-[7px] font-black capitalize tracking-wider opacity-60 leading-none mb-0.5">{date.split('-')[2]}</span>
            <span className="text-[9px] font-bold tracking-tight leading-none">{new Date(date).toLocaleDateString(undefined, { weekday: 'short' }).toUpperCase()}</span>
          </button>
        ))}
      </div>


      {/* DIRECTORY LIST */}
      <div className="md:hidden p-2 sm:p-3 space-y-1.5">
        <GroupsStudent
          students={filteredStudents}
          canEdit={canEditAttendance && isLessonDay && !isCanceledDay}
          attendanceData={attendanceData}
          onAttendanceChange={refetchAttends}
          onLocalAttendanceChange={canEditAttendance ? handleLocalAttendanceChange : undefined}
          localOverrides={mergedAttendanceForDate}
          groupId={group_id}
          selectedDate={selectedDate}
          isLessonDay={isLessonDay}
          isCanceledDay={isCanceledDay}
          mode="card"
          currentBranchId={branchID}
          markedStudents={markedStudents}
          onToggleMark={(id) => manageableIds.has(Number(id)) && uiDispatch({ type: "TOGGLE_MARK", payload: id })}
        />
      </div>

      <div className="hidden md:block w-full max-w-full overflow-x-auto text-[var(--text-primary)]">
        <table className="w-full min-w-[980px] text-left border-collapse">
          <thead>
            <tr className="border-b border-[var(--border-glass)] text-[var(--text-muted)] text-[9px] font-black uppercase tracking-[0.28em]">
              <th className="px-3 py-5 w-14 text-center">
                <div 
                  onClick={() => {
                    if (markedCount === manageableStudents.length && manageableStudents.length > 0) {
                      uiDispatch({ type: "CLEAR_MARKS" });
                    } else {
                      uiDispatch({ type: "SELECT_ALL_MARKS", payload: manageableStudents });
                    }
                  }}
                  className="cursor-pointer flex items-center justify-center w-full h-full"
                >
                  <div className={`w-4 h-4 rounded flex items-center justify-center transition-all ${markedCount === manageableStudents.length && manageableStudents.length > 0 ? 'bg-[var(--gold)] border-[var(--gold)] text-white shadow-[0_0_8px_rgba(184,134,11,0.5)]' : 'border-[var(--border-glass)] border bg-transparent text-transparent hover:border-[var(--gold)]/50'}`}>
                    {markedCount === manageableStudents.length && manageableStudents.length > 0 && <Check size={12} strokeWidth={3} />}
                  </div>
                </div>
              </th>
              <th className="px-4 py-5 whitespace-nowrap">O&apos;quvchi</th>
              <th className="px-4 py-5 text-center whitespace-nowrap">To&apos;lov holati</th>
              <th className="px-4 py-5 text-center whitespace-nowrap">Imtiyoz</th>
              <th className="px-4 py-5 whitespace-nowrap">Telefon</th>
              <th className="px-4 py-5 text-center whitespace-nowrap">Davomat</th>
              <th className="px-4 py-5 whitespace-nowrap">Izoh</th>
              <th className="sticky right-0 z-20 bg-[var(--bg-panel)] border-l border-[var(--border-glass)] shadow-[-8px_0_16px_-6px_var(--shadow-color)] px-4 py-5 text-center whitespace-nowrap">Amallar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-glass)]">
            <GroupsStudent
              students={filteredStudents}
              canEdit={canEditAttendance && isLessonDay && !isCanceledDay}
              attendanceData={attendanceData}
              onAttendanceChange={refetchAttends}
              onLocalAttendanceChange={canEditAttendance ? handleLocalAttendanceChange : undefined}
              localOverrides={mergedAttendanceForDate}
              groupId={group_id}
              selectedDate={selectedDate}
              isLessonDay={isLessonDay}
              isCanceledDay={isCanceledDay}
              mode="table"
              currentBranchId={branchID}
              markedStudents={markedStudents}
              onToggleMark={(id) => manageableIds.has(Number(id)) && uiDispatch({ type: "TOGGLE_MARK", payload: id })}
            />
          </tbody>
        </table>
      </div>
      <AddSpecialLessonModal
        isOpen={isSpecialLessonModalOpen}
        onClose={() => setIsSpecialLessonModalOpen(false)}
        groupId={group_id}
        onAdded={() => {
          queryClient.invalidateQueries(['group-lesson-dates', group_id]);
          refetchAttends();
        }}
      />
    </div>
  );
};


export default AttendanceSection;
