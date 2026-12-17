import { useNavigate } from "react-router-dom";
import api from "../../tokenUpdater/updater";
import toast from "react-hot-toast";
import { Smartphone, Check, X as XIcon, User, Send, ShieldCheck, ArrowRightLeft, Trash2, MoreVertical, Snowflake, Sun, StickyNote, Pencil } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import StudentTransferModal from "./GroupDetails/StudentTransferModal";
import StudentNoteModal from "./GroupDetails/StudentNoteModal";
import { useState, useRef, useEffect } from "react";
import { db } from "../../db/db";
import { formatPhoneForDisplayAndTel } from "../../utils/phoneUtils";

// 3 nuqta dropdown menu komponenti
function StudentActionMenu({ item: displayedItem, onColor, onTransfer, onDelete, onToggleFreeze, menuOpenId, setMenuOpenId }) {
  const item = displayedItem.current_is_frozen === undefined ? displayedItem :
    { ...displayedItem, is_frozen: displayedItem.current_is_frozen };
  const menuRef = useRef(null);
  const colorInputRef = useRef(null);
  const desktopColorInputRef = useRef(null);
  const isOpen = menuOpenId === item.id;

  useEffect(() => {
    if (!isOpen) return;
    const handleClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpenId(null);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [isOpen, setMenuOpenId]);

  if (item.is_current_member === false) return null;

  return (
    <div className="flex items-center justify-center gap-1.5 flex-nowrap">
      {/* 1. Kompyuter va Planshet uchun ochiq tugmalar */}
      <div className="hidden md:flex items-center gap-1.5 flex-nowrap">
        <div className="relative" title="Rang tanlash">
          <input
            ref={desktopColorInputRef}
            type="color"
            defaultValue={item.color && item.color !== '#ffffff' ? item.color : '#000000'}
            className="absolute inset-0 opacity-0 w-full h-full cursor-pointer z-10"
            onChange={(e) => {
              onColor(item.id, e.target.value);
            }}
          />
          <div
            className="w-9 h-9 bg-[var(--bg-void)] text-[var(--text-secondary)] rounded-xl border border-[var(--border-glass)] flex items-center justify-center hover:text-[var(--gold)] hover:border-[var(--gold)]/50 transition-all cursor-pointer"
            onClick={(e) => { e.stopPropagation(); desktopColorInputRef.current?.click(); }}
          >
            <div
              className="w-5 h-5 rounded-full border-2 border-[var(--border-glass)] shadow-md"
              style={{ backgroundColor: item.color && item.color !== '#ffffff' ? item.color : '#555' }}
            />
          </div>
        </div>

        {/* Muzlatish / Eritish tugmasi */}
        <button
          onClick={(e) => { e.stopPropagation(); onToggleFreeze && onToggleFreeze(item); }}
          className={`w-9 h-9 rounded-xl border flex items-center justify-center hover:scale-105 active:scale-95 transition-all ${
            item.is_frozen
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-[0_0_12px_rgba(245,158,11,0.35)] hover:bg-amber-500/30'
              : 'bg-sky-500/10 text-sky-400 border-sky-400/25 hover:bg-sky-500/20 hover:border-sky-400/50'
          }`}
          title={item.is_frozen ? "Muzdan chiqarish (Eritish)" : "O'quvchini muzlatish"}
        >
          {item.is_frozen ? (
            <Sun size={15} className="text-amber-400 animate-pulse" />
          ) : (
            <Snowflake size={14} className="text-sky-400" />
          )}
        </button>

        <button
          onClick={(e) => { e.stopPropagation(); onTransfer(item); }}
          className="w-9 h-9 bg-[var(--gold-dim)] text-[var(--gold)] rounded-xl border border-[var(--gold)]/20 flex items-center justify-center hover:scale-105 active:scale-95 transition-all"
          title="Guruhga ko'chirish"
        >
          <ArrowRightLeft size={14} />
        </button>

        <button
          onClick={(e) => { e.stopPropagation(); onDelete(item); }}
          className="w-9 h-9 bg-red-500/10 text-red-500 rounded-xl border border-red-500/20 flex items-center justify-center hover:scale-105 active:scale-95 transition-all"
          title="O'chirish / Arxiv"
        >
          <Trash2 size={14} />
        </button>
      </div>

      {/* 2. Mobil qurilmalar uchun 3 nuqta (Dropdown) */}
      <div className="relative md:hidden" ref={menuRef}>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setMenuOpenId(isOpen ? null : item.id); }}
            style={{ borderRadius: '4px' }}
            className="w-8 h-8 !p-0 !rounded bg-[var(--bg-void)] border border-[var(--border-glass)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--gold)] hover:border-[var(--gold)]/30 transition-all active:scale-90 shrink-0"
            title="Amallar"
          >
          <MoreVertical size={15} className="w-[15px] h-[15px] shrink-0" />
        </button>

        {isOpen && (
          <div
            className="absolute right-0 top-full mt-1.5 w-56 max-w-[calc(100vw-24px)] bg-[var(--bg-void)] border border-[var(--border-glass)] rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 origin-top-right"
            style={{ zIndex: 99999 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Muzlatish / Muzdan chiqarish (Eritish) */}
            <button
              onClick={() => { onToggleFreeze && onToggleFreeze(item); setMenuOpenId(null); }}
              className={`w-full flex items-center gap-3 px-4 py-3 transition-colors text-left border-b border-[var(--border-glass)]/40 ${
                item.is_frozen 
                  ? "bg-amber-500/15 hover:bg-amber-500/25 text-amber-300" 
                  : "hover:bg-sky-500/10 text-sky-400"
              }`}
            >
              {item.is_frozen ? (
                <Sun size={15} className="shrink-0 text-amber-400" />
              ) : (
                <Snowflake size={14} className="shrink-0 text-sky-400" />
              )}
              <span className="text-[10px] font-black capitalize tracking-wider">
                {item.is_frozen ? "☀️ Muzdan chiqarish (Eritish)" : "❄️ Muzlatish"}
              </span>
            </button>

            {/* Rang berish */}
            <div
              className="relative flex items-center gap-3 px-4 py-3 hover:bg-[var(--gold)]/5 transition-colors cursor-pointer border-b border-[var(--border-glass)]/40"
              onClick={() => colorInputRef.current?.click()}
            >
              <div
                className="w-5 h-5 rounded-full border-2 border-[var(--border-glass)] shrink-0 shadow-md"
                style={{ backgroundColor: item.color && item.color !== '#ffffff' ? item.color : '#555' }}
              />
              <span className="text-[10px] font-black text-[var(--text-primary)] capitalize tracking-wider">Rang berish</span>
              <input
                ref={colorInputRef}
                type="color"
                defaultValue={item.color && item.color !== '#ffffff' ? item.color : '#000000'}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                onChange={(e) => {
                  onColor(item.id, e.target.value);
                  setMenuOpenId(null);
                }}
              />
            </div>

            {/* Ko'chirish */}
            <button
              onClick={() => { onTransfer(item); setMenuOpenId(null); }}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-[var(--gold)]/5 transition-colors text-left border-b border-[var(--border-glass)]/40"
            >
              <ArrowRightLeft size={14} className="text-[var(--gold)] shrink-0" />
              <span className="text-[10px] font-black text-[var(--text-primary)] capitalize tracking-wider">Guruhga ko'chirish</span>
            </button>

            {/* O'chirish */}
            <button
              onClick={() => { onDelete(item); setMenuOpenId(null); }}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-red-500/10 transition-colors text-left"
            >
              <Trash2 size={14} className="text-red-500 shrink-0" />
              <span className="text-[10px] font-black text-red-500 capitalize tracking-wider">O'chirish / Arxiv</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function GroupsStudent({
  students,
  canEdit,
  attendanceData,
  onAttendanceChange,
  onLocalAttendanceChange,
  localOverrides = {},
  groupId,
  selectedDate,
  isLessonDay,
  isCanceledDay = false,
  mode = 'table',
  currentBranchId,
  markedStudents = {},
  onToggleMark
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [studentToTransfer, setStudentToTransfer] = useState(null);
  const [menuOpenId, setMenuOpenId] = useState(null);
  const [noteModalStudent, setNoteModalStudent] = useState(null);

  const handleOpenTransfer = (student) => {
    setStudentToTransfer(student);
    setTransferModalOpen(true);
  };

  const handleTransferSuccess = () => {
    // Guruh ma'lumotlarini yangilash
    queryClient.invalidateQueries({ queryKey: ['group-detail', String(groupId)] });
    queryClient.invalidateQueries({ queryKey: ['group-detail', Number(groupId)] });
    queryClient.invalidateQueries({ queryKey: ['attendance'] });
    if (onAttendanceChange) onAttendanceChange();
  };

  const handleDeleteStudent = async (student) => {
    if (!confirm(`"${student.full_name}" ni guruhdan olib tashlamoqchimisiz?`)) return;
    try {
      await api.delete(`/groups/students/${student.id}/`);
      queryClient.invalidateQueries({ queryKey: ['group-detail', String(groupId)] });
      queryClient.invalidateQueries({ queryKey: ['group-detail', Number(groupId)] });
      toast.success("O'quvchi guruhdan olib tashlandi");
    } catch (err) {
      toast.error(err.response?.data?.detail || "O'chirishda xatolik yuz berdi");
    }
  };

  const handleToggleFreeze = async (student) => {
    const isCurrentlyFrozen = Boolean(student.is_frozen);
    const actionText = isCurrentlyFrozen 
      ? "muzdan chiqarmoqchimisiz (eritmoqchimisiz)" 
      : "muzlatib qo'ymoqchimisiz";
    if (!confirm(`"${student.full_name}" ni guruhda ${actionText}?`)) return;

    // 1. Optimistik UI yangilash (Darhol foydalanuvchiga ko'rinishi uchun)
    const updateStudentFreezeInList = (old) => {
      if (!old) return old;
      const toggle = (list) => list.map(s => Number(s.id) === Number(student.id) ? { ...s, is_frozen: !isCurrentlyFrozen } : s);
      if (Array.isArray(old)) return toggle(old);
      if (old.results && Array.isArray(old.results)) return { ...old, results: toggle(old.results) };
      return old;
    };
    queryClient.setQueriesData({ queryKey: ['group-students'] }, updateStudentFreezeInList);
    queryClient.setQueriesData({ queryKey: ['group-detail'] }, updateStudentFreezeInList);

    try {
      const res = await api.post(`/groups/groups/${groupId}/toggle-freeze-student/`, {
        student_id: student.id
      });

      // 2. Offline / Dexie query cache'ni darhol yangilash
      try {
        const cacheKey = `group-students_${groupId}`;
        const cached = (await db.query_cache.get(cacheKey)) || (await db.query_cache.get(`group-students_${Number(groupId)}`));
        if (cached?.data && Array.isArray(cached.data)) {
          const updated = cached.data.map(s => Number(s.id) === Number(student.id) ? { ...s, is_frozen: !isCurrentlyFrozen } : s);
          await db.query_cache.put({ ...cached, data: updated });
        }
      } catch (_) {}

      // 3. Tanstack Query keshlarini to'liq qayta yangilash (Invalidate)
      queryClient.invalidateQueries({ queryKey: ['group-students', groupId] });
      queryClient.invalidateQueries({ queryKey: ['group-students', String(groupId)] });
      queryClient.invalidateQueries({ queryKey: ['group-students', Number(groupId)] });
      queryClient.invalidateQueries({ queryKey: ['group-students'] });
      queryClient.invalidateQueries({ queryKey: ['group-detail', String(groupId)] });
      queryClient.invalidateQueries({ queryKey: ['group-detail', Number(groupId)] });
      queryClient.invalidateQueries({ queryKey: ['group-detail'] });
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
      if (onAttendanceChange) onAttendanceChange();

      const successMsg = res.data?.detail || res.data?.status || (isCurrentlyFrozen ? "O'quvchi muzdan chiqarildi (eritildi)" : "O'quvchi muzlatildi");
      toast.success(successMsg, { icon: isCurrentlyFrozen ? '☀️' : '❄️' });
    } catch (err) {
      // Xatolik bo'lsa orqaga qaytarish
      queryClient.invalidateQueries({ queryKey: ['group-students'] });
      queryClient.invalidateQueries({ queryKey: ['group-detail'] });
      toast.error(err.response?.data?.detail || err.response?.data?.error || "Amalni bajarishda xatolik yuz berdi");
    }
  };

  const isConfirmMode = Boolean(onLocalAttendanceChange);

  const handleColorChange = async (studentId, newColor) => {
    try {
      await api.patch(`/groups/students/${studentId}/`, { color: newColor });
      queryClient.invalidateQueries({ queryKey: ['group-detail', String(groupId)] });
      queryClient.invalidateQueries({ queryKey: ['group-detail', Number(groupId)] });
      queryClient.invalidateQueries({ queryKey: ['group-students'] });
      toast.success("Rang saqlandi", { id: 'color-success' });
    } catch (err) {
      toast.error("Rangni saqlashda xatolik");
    }
  };

  const handleSaveNote = async (student, newNote) => {
    const cleanedNote = newNote || "";
    try {
      const res = await api.post('/homework_attends/attendances/lesson-note/', {
        student_id: student.id,
        group_id: groupId,
        date: selectedDate,
        note: cleanedNote,
      });

      const savedNote = res?.data?.note ?? cleanedNote;
      const patchStudentList = (list) =>
        Array.isArray(list)
          ? list.map((s) =>
              Number(s.id) === Number(student.id)
                ? { ...s, lesson_note: savedNote, lesson_note_date: selectedDate }
                : s
            )
          : list;

      queryClient.setQueriesData({ queryKey: ['attendance-roster'] }, (old, query) => {
        // Boshqa sanalardagi roster keshini buzmaslik uchun faqat shu sanaga tegishli keshni yangilaymiz
        const keyDate = query?.queryKey?.[2];
        if (keyDate && String(keyDate) !== String(selectedDate)) return old;
        if (!old) return old;
        if (Array.isArray(old.students)) {
          return { ...old, students: patchStudentList(old.students) };
        }
        if (Array.isArray(old)) return patchStudentList(old);
        return old;
      });

      try {
        const cacheKey = `attendance-roster_${groupId}_${selectedDate}`;
        const cached = await db.query_cache.get(cacheKey);
        if (cached?.data) {
          const updatedData = Array.isArray(cached.data)
            ? patchStudentList(cached.data)
            : Array.isArray(cached.data?.students)
            ? { ...cached.data, students: patchStudentList(cached.data.students) }
            : cached.data;
          await db.query_cache.put({
            ...cached,
            data: updatedData,
            updated_at: new Date().toISOString(),
          });
        }
      } catch (_) {}

      queryClient.invalidateQueries({ queryKey: ['attendance-roster', groupId, selectedDate] });
      queryClient.invalidateQueries({ queryKey: ['student-monthly-attendance'] });

      toast.success(
        savedNote ? `${selectedDate} uchun izoh saqlandi` : `${selectedDate} izohi tozalandi`,
        { id: 'student-note-success' }
      );
      return true;
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Izohni saqlashda xatolik yuz berdi");
      return false;
    }
  };

  const handleToggle = async (attendanceId, currentStatus, studentId, studentName) => {
    if (!groupId) return;
    if (!canEdit || !isLessonDay || isCanceledDay) {
      toast.error("Bu kun dars kuni emas yoki dars bekor qilingan! Davomat olib bo'lmaydi.");
      return;
    }

    // Dars kunlarida davomat holati: Keldi (true) <-> Kelmadi (false)
    const nextStatus = currentStatus === false ? true : false;

    if (isConfirmMode) {
      onLocalAttendanceChange(studentId, nextStatus);
      return;
    }

    try {
      const payload = {
        is_present: nextStatus,
        student_id: studentId,
        date: selectedDate
      };

      if (attendanceId) {
        payload.id = attendanceId;
      }

      // Agar status undefined bo'lsa va allaqachon rekord bo'lsa - o'chirib tashlaymiz
      if (nextStatus === undefined && attendanceId) {
        await api.delete(`/homework_attends/attendances/${attendanceId}/?group_id=${groupId}`);
      } else if (nextStatus !== undefined) {
        await api.post(`/homework_attends/attendances/?group_id=${groupId}`, payload);
      }

      if (onAttendanceChange) onAttendanceChange();

      const msg = nextStatus === true ? "Keldi" : nextStatus === false ? "Kelmagan" : "O'chirildi";
      toast.success(msg, { id: 'attend-success' });
    } catch (error) {
      toast.error(error.response?.data?.detail || "Xatolik yuz berdi");
    }
  };

  return (
    <>
      {students.map((item, index) => {
        const attendanceArray = Array.isArray(attendanceData) ? attendanceData : [];
        const studentAttendance = attendanceArray.find(a => Number(a.student_id) === Number(item.id));

        // Senior Fix: O'quvchi guruhga qo'shilgan sanadan oldingi darslarni ko'rsatmaslik
        const joinDateStr = item.joined_at ? item.joined_at.split('T')[0] : null;
        const isJoinedLater = item.can_mark === true ? false : joinDateStr && selectedDate < joinDateStr;

        const defaultState = (isLessonDay && !isJoinedLater && item.can_mark !== false) ? true : undefined;

        let isPresent;
        if (item.id in localOverrides) {
          isPresent = localOverrides[item.id];
        } else if (studentAttendance) {
          // AGAR dars kuni bo'lmasa va mentor hali tasdiqlamagan bo'lsa (?) ko'rsatamiz
          if (!isLessonDay && !studentAttendance.marked_by) {
            isPresent = undefined;
          } else {
            isPresent = studentAttendance.is_present;
          }
        } else {
          isPresent = defaultState;
        }

        const attId = studentAttendance?.id;
        const phoneInfo = formatPhoneForDisplayAndTel(item.phone);
        const trimmedNote = (item.lesson_note || "").trim();

        const renderStatusBadge = (compact = false) => {
          if (!item.status || item.status === 'regular') return null;

          const configs = {
            discount: { label: "Imtiyozli", color: "text-amber-500", bg: "bg-amber-500/10", border: "border-amber-500/20" },
            low_income: { label: "Kam Ta'minlangan", color: "text-indigo-400", bg: "bg-indigo-400/10", border: "border-indigo-400/20" },
            negotiated: { label: "Kelishilgan Narx", color: "text-rose-400", bg: "bg-rose-400/10", border: "border-rose-400/20" },
            teacher_negotiated: { label: "O'qituvchi kelishgan", color: "text-cyan-400", bg: "bg-cyan-400/10", border: "border-cyan-400/20" },
          };
          const config = configs[item.status] || { label: item.status, color: "text-[var(--gold)]", bg: "bg-[var(--gold)]/10", border: "border-[var(--gold)]/20" };

          return (
            <div className={`inline-flex items-center border font-black capitalize tracking-tight shadow-sm ${
              compact ? "px-1.5 py-0.5 rounded text-[9px]" : "px-3 py-1.5 rounded-xl text-[9px]"
            } ${config.bg} ${config.color} ${config.border}`}>
              {config.label}
            </div>
          );
        };

        const renderPaymentBadge = (compact = false) => {
          if (item.is_frozen) {
            return (
              <div
                className={`inline-flex items-center gap-1.5 font-black uppercase border shrink-0 transition-all bg-sky-500/15 text-sky-300 border-sky-400/40 shadow-[0_0_10px_rgba(56,189,248,0.2)] ${
                  compact ? "rounded px-2 py-0.5 text-[8px] tracking-wide" : "rounded-lg px-3 py-1 text-[8px] tracking-widest"
                }`}
                title="O'quvchi muzlatilgan — to'lov kvitansiyalari yaratilmaydi"
              >
                <Snowflake size={10} className="animate-pulse shrink-0 text-sky-400" />
                <span>Muzlatilgan</span>
              </div>
            );
          }
          if (item.can_mark === false && !item.current_payment_id) {
            return <span className="text-[10px] font-medium text-[var(--text-muted)]">Bu oy uchun hisob yo‘q</span>;
          }
          const isPaid = Boolean(item.current_payment_status);
          return (
            <div
              className={`inline-flex items-center gap-1.5 font-black capitalize border shrink-0 transition-all ${
                compact ? "rounded px-2 py-0.5 text-[8px] tracking-wide" : "rounded-lg px-3 py-1 text-[8px] tracking-widest"
              } ${
                isPaid
                  ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/25"
                  : "bg-red-500/10 text-red-500 border-red-500/25 shadow-[0_0_8px_rgba(239,68,68,0.15)]"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  isPaid ? "bg-emerald-500" : "bg-red-500 animate-pulse"
                }`}
              />
              <span>{isPaid ? "To'langan" : "Qarzdor"}</span>
            </div>
          );
        };

        if (mode === 'table') {
          return (
            <tr
              key={item.id || index}
              className={`group transition-all border-b use-dynamic-border-left ${
                item.is_frozen
                  ? 'bg-sky-500/10 hover:bg-sky-500/15 border-sky-400/30 shadow-[inset_0_0_20px_rgba(56,189,248,0.12)]'
                  : 'hover:bg-[var(--bg-void)]/40 border-[var(--border-glass)]/20'
              }`}
              style={item.is_frozen ? { 
                borderLeft: '6px solid #38bdf8',
                '--card-color': '#38bdf8'
              } : (item.color && item.color !== '#ffffff' ? { 
                borderLeft: `6px solid ${item.color}`,
                '--card-color': item.color
              } : {})}
            >
              <td className="px-3 py-3 text-center relative group/mark">
                <div
                  onClick={(e) => { e.stopPropagation(); onToggleMark(item.id); }}
                  className="flex items-center justify-center cursor-pointer w-full h-full min-h-[2rem] relative"
                >
                  <span className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 font-mono opacity-40 text-[9px] transition-all duration-300 ${markedStudents[item.id] || Object.keys(markedStudents || {}).length > 0 ? 'opacity-0 scale-50' : 'opacity-100 scale-100 group-hover/mark:opacity-0 group-hover/mark:scale-50'}`}>
                    {index + 1 < 10 ? `0${index + 1}` : index + 1}
                  </span>

                  <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 transition-all duration-300 flex items-center justify-center ${markedStudents[item.id] || Object.keys(markedStudents || {}).length > 0 ? 'opacity-100 scale-100' : 'opacity-0 scale-50 group-hover/mark:opacity-100 group-hover/mark:scale-100'}`}>
                    <div className={`w-4 h-4 rounded flex items-center justify-center transition-all ${markedStudents[item.id] ? 'bg-[var(--gold)] border-[var(--gold)] text-white shadow-[0_0_8px_rgba(184,134,11,0.5)]' : 'border-[var(--border-glass)] border bg-[var(--bg-void)] text-transparent hover:border-[var(--gold)]/50'}`}>
                      {markedStudents[item.id] && <Check size={12} strokeWidth={3} />}
                    </div>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                <div
                  onClick={() => navigate(`students/${item.id}${currentBranchId && currentBranchId !== 'null' && currentBranchId !== 'undefined' ? `?branch=${currentBranchId}` : ''}`)}
                  className="flex items-center gap-3 cursor-pointer group/user"
                >
                  <div className={`w-8 h-8 shrink-0 rounded-lg border flex items-center justify-center font-bold transition-all overflow-hidden shadow-inner ${
                    item.is_frozen
                      ? 'bg-sky-500/20 border-sky-400/50 text-sky-300'
                      : 'bg-[var(--bg-void)] border-[var(--border-glass)] text-[var(--gold)] group-hover/user:border-[var(--gold)]/50'
                  }`}>
                    {item.image ? <img src={item.image} className="w-full h-full object-cover" /> : <User size={14} />}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className={`text-[13px] font-black transition-colors capitalize tracking-tight leading-tight whitespace-nowrap overflow-hidden ${
                        item.is_frozen ? 'text-sky-200 group-hover:text-sky-300' : 'text-[var(--text-primary)] group-hover:text-[var(--gold)]'
                      }`}>
                        {item.full_name}
                        {item.can_mark === false && <span className="block text-[10px] font-normal text-[var(--text-muted)]">{item.attendance_unavailable_reason || 'Bu sana uchun davomat olinmaydi'}</span>}
                      </h4>
                      {item.is_frozen && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[8px] font-black uppercase tracking-wider bg-sky-500/20 text-sky-300 border border-sky-400/40 shadow-[0_0_8px_rgba(56,189,248,0.25)]">
                          <Snowflake size={9} /> Muzlatilgan
                        </span>
                      )}
                    </div>
                    <p className="text-[8px] font-black text-[var(--text-muted)] capitalize tracking-widest mt-0.5 opacity-60">ID:{item.id}</p>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3 text-center whitespace-nowrap">
                {renderPaymentBadge(false)}
              </td>
              <td className="px-4 py-3 text-center whitespace-nowrap">
                {renderStatusBadge()}
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                <div className="flex items-center gap-2.5">
                  {phoneInfo.href ? (
                    <a
                      href={phoneInfo.href}
                      onClick={(e) => e.stopPropagation()}
                      title={`Qo'ng'iroq qilish: ${phoneInfo.display}`}
                      className="inline-flex items-center gap-1.5 px-2 py-1 -mx-1 rounded-lg text-[13px] font-bold font-mono tracking-wide text-[var(--text-primary)] hover:text-[var(--gold)] hover:bg-[var(--gold-dim)] active:scale-95 transition-all whitespace-nowrap"
                    >
                      <Smartphone size={13} className="text-[var(--gold)] shrink-0" />
                      <span>{phoneInfo.display}</span>
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-[13px] font-bold font-mono text-[var(--text-muted)] opacity-60 whitespace-nowrap">
                      <Smartphone size={13} className="text-[var(--text-muted)] shrink-0" />
                      <span>{phoneInfo.display}</span>
                    </span>
                  )}
                  <div className="flex gap-1.5 shrink-0">
                    <div className={`${item.telegram_id ? "opacity-100" : "opacity-20"}`} title="Bot">
                      <Send size={11} className="text-indigo-400" />
                    </div>
                    <div className={`${item.parent_telegram_id ? "opacity-100" : "opacity-20"}`} title="Ota-ona">
                      <ShieldCheck size={11} className="text-[var(--gold)]" />
                    </div>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3 text-center whitespace-nowrap">
                {item.is_frozen ? (
                  <div className="flex items-center justify-center gap-1.5">
                    <div className="h-8 px-3 rounded-xl bg-sky-500/20 text-sky-200 border border-sky-400/40 flex items-center justify-center gap-1.5 text-[9px] font-black uppercase tracking-widest shadow-[0_0_10px_rgba(56,189,248,0.25)] select-none" title="O'quvchi muzlatilgan — davomat olinmaydi">
                      <Snowflake size={12} className="text-sky-300 shrink-0 animate-pulse" />
                      <span>Muzlatilgan</span>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleToggleFreeze(item); }}
                      className="h-8 px-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 flex items-center gap-1 text-[9px] font-black tracking-wider transition-all hover:scale-105 active:scale-95 shadow-sm"
                      title="Muzdan chiqarish (Eritish)"
                    >
                      <Sun size={11} className="text-amber-400" />
                      <span>Eritish</span>
                    </button>
                  </div>
                ) : item.can_mark !== false && typeof isLessonDay === 'boolean' ? (
                  <button
                    disabled={!canEdit || !isLessonDay || isCanceledDay}
                    title={!isLessonDay || isCanceledDay ? 'Bu sanada dars yo‘q — davomat olinmaydi' : !canEdit ? 'Bu sanani tahrirlash mumkin emas' : undefined}
                    onClick={(e) => { e.stopPropagation(); handleToggle(attId, isPresent, item.id, item.full_name); }}
                    className={`h-9 px-6 rounded-xl text-[9px] font-black capitalize tracking-[0.2em] inline-flex items-center justify-center gap-2 transition-all shadow-md active:scale-90 disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none ${isPresent === true
                      ? 'bg-emerald-500 text-white shadow-emerald-500/20'
                      : isPresent === false
                        ? 'bg-red-500 text-white shadow-red-500/20'
                        : 'bg-[var(--bg-void)]/50 text-[var(--text-muted)] border border-[var(--border-glass)]'
                      }`}
                  >
                    {isPresent === true ? <Check size={14} /> : isPresent === false ? <XIcon size={14} /> : <span className="text-[12px] font-bold">?</span>}
                    <span>{isPresent === true ? 'Keldi' : isPresent === false ? "Yo'q" : '?'}</span>
                  </button>
                ) : (
                  <div className="flex justify-center" title={!isLessonDay ? "Bu kun guruh jadvalida dars kuni emas" : isCanceledDay ? "Dars bekor qilingan" : undefined}>
                    {isPresent === true ? (
                      <Check size={16} className="text-emerald-500" />
                    ) : isPresent === false ? (
                      <XIcon size={16} className="text-red-500" />
                    ) : (
                      <span className="text-[12px] font-bold text-[var(--text-muted)] opacity-30 select-none" title="Dars yo'q">-</span>
                    )}
                  </div>
                )}
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setNoteModalStudent(item);
                  }}
                  title={trimmedNote || "Izoh yozish"}
                  className={`group/note inline-flex items-center gap-1.5 max-w-[190px] px-2.5 py-1.5 rounded-xl border text-left transition-all ${
                    trimmedNote
                      ? "bg-[var(--gold-dim)] border-[var(--gold)]/30 text-[var(--text-primary)] hover:border-[var(--gold)]"
                      : "bg-[var(--bg-void)]/60 border-dashed border-[var(--border-glass)] text-[var(--text-muted)] hover:border-[var(--gold)]/50 hover:text-[var(--gold)]"
                  }`}
                >
                  <StickyNote
                    size={13}
                    className={trimmedNote ? "text-[var(--gold)] shrink-0" : "text-[var(--text-muted)] group-hover/note:text-[var(--gold)] shrink-0"}
                  />
                  <span className="truncate text-[11px] font-semibold">
                    {trimmedNote || "+ Izoh"}
                  </span>
                  {trimmedNote && (
                    <Pencil size={11} className="text-[var(--gold)] opacity-60 group-hover/note:opacity-100 shrink-0" />
                  )}
                </button>
              </td>
              {/* 3 nuqta: amallar (sticky o'ng ustun) */}
              <td className="sticky right-0 z-10 bg-[var(--bg-panel)] border-l border-[var(--border-glass)] shadow-[-8px_0_16px_-6px_var(--shadow-color)] px-3 py-3 text-center whitespace-nowrap">
                <StudentActionMenu
                  item={item}
                  onColor={handleColorChange}
                  onTransfer={handleOpenTransfer}
                  onDelete={handleDeleteStudent}
                  onToggleFreeze={handleToggleFreeze}
                  menuOpenId={menuOpenId}
                  setMenuOpenId={setMenuOpenId}
                />
              </td>
            </tr>
          );
        }

        return (
          <div key={item.id || index}
               className={`lux-card !rounded-[5px] !px-2.5 !py-2 group transition-all shadow-sm relative overflow-visible use-dynamic-border-left ${
                 item.is_frozen
                   ? 'bg-sky-500/10 hover:bg-sky-500/15 !border-sky-400/40 shadow-[0_0_14px_rgba(56,189,248,0.16)]'
                   : markedStudents[item.id] ? 'border-[var(--gold)] bg-[var(--gold)]/5' : 'border-[var(--border-glass)]/30 hover:border-[var(--gold)]/40'
               }`}
               style={{
                 borderRadius: '5px',
                 '--btn-radius': '4px',
                 zIndex: menuOpenId === item.id ? 9999 : 1,
                 borderLeft: item.is_frozen ? '4px solid #38bdf8' : (item.color && item.color !== '#ffffff' ? `4px solid ${item.color}` : undefined),
                 '--card-color': item.is_frozen ? '#38bdf8' : (item.color && item.color !== '#ffffff' ? item.color : undefined)
               }}
          >
            {/* 1-qator: Belgilash + Ism + Bot/Ota-ona + Davomat + 3 nuqta */}
            <div className="flex items-center justify-between gap-1.5 min-w-0">
              <div className="flex items-center gap-1.5 flex-1 min-w-0">
                <div
                  onClick={(e) => { e.stopPropagation(); onToggleMark(item.id); }}
                  className="cursor-pointer p-1 -ml-1 flex items-center justify-center shrink-0"
                >
                  <div className={`w-4 h-4 rounded flex items-center justify-center transition-all ${markedStudents[item.id] ? 'bg-[var(--gold)] border-transparent text-white shadow-[0_0_8px_rgba(184,134,11,0.5)]' : 'border-[var(--text-muted)]/40 border bg-[var(--bg-void)] text-transparent hover:border-[var(--gold)]/50'}`}>
                    {markedStudents[item.id] && <Check size={11} strokeWidth={3} />}
                  </div>
                </div>

                <div
                  onClick={() => navigate(`students/${item.id}${currentBranchId && currentBranchId !== 'null' && currentBranchId !== 'undefined' ? `?branch=${currentBranchId}` : ''}`)}
                  className="flex-1 min-w-0 cursor-pointer"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <h4 className={`text-[13px] font-black capitalize tracking-tight leading-snug truncate ${
                      item.is_frozen ? 'text-sky-200' : 'text-[var(--text-primary)]'
                    }`}>
                      {item.full_name}
                    </h4>
                    <div className="flex items-center gap-1 shrink-0">
                      <Send size={9} className={item.telegram_id ? "text-indigo-400 opacity-100" : "text-[var(--text-muted)] opacity-20"} />
                      <ShieldCheck size={9} className={item.parent_telegram_id ? "text-[var(--gold)] opacity-100" : "text-[var(--text-muted)] opacity-20"} />
                    </div>
                  </div>
                  {item.can_mark === false && (
                    <span className="block text-[9px] font-normal text-[var(--text-muted)] truncate leading-tight">
                      {item.attendance_unavailable_reason || 'Bu sana uchun davomat olinmaydi'}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {item.is_frozen ? (
                  <div className="flex items-center gap-1">
                    <div className="h-8 px-2 rounded bg-sky-500/20 text-sky-200 border border-sky-400/40 flex items-center justify-center gap-1 text-[9px] font-black uppercase tracking-wider select-none" title="O'quvchi muzlatilgan">
                      <Snowflake size={11} className="text-sky-300 shrink-0" />
                    </div>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleToggleFreeze(item); }}
                      className="h-8 !px-2 !py-0 !rounded bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 flex items-center gap-1 text-[10px] font-black transition-all active:scale-95"
                      title="Muzdan chiqarish (Eritish)"
                    >
                      <Sun size={11} className="text-amber-400 shrink-0" />
                      <span>Eritish</span>
                    </button>
                  </div>
                ) : item.can_mark !== false && typeof isLessonDay === 'boolean' ? (
                  <button
                    type="button"
                    disabled={!canEdit || !isLessonDay || isCanceledDay}
                    title={!isLessonDay || isCanceledDay ? 'Bu sanada dars yo‘q — davomat olinmaydi' : !canEdit ? 'Bu sanani tahrirlash mumkin emas' : undefined}
                    onClick={(e) => { e.stopPropagation(); handleToggle(attId, isPresent, item.id, item.full_name); }}
                    className={`h-8 !px-2.5 !py-0 !rounded flex items-center justify-center gap-1 transition-all shadow-sm active:scale-95 text-[11px] font-black tracking-wide disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none shrink-0 ${isPresent === true
                      ? 'bg-emerald-500 text-white shadow-emerald-500/20'
                      : isPresent === false
                        ? 'bg-red-500 text-white shadow-red-500/20'
                        : 'bg-[var(--bg-void)]/50 text-[var(--text-muted)] border border-[var(--border-glass)]'
                      }`}
                  >
                    {isPresent === true ? <Check size={13} className="shrink-0" /> : isPresent === false ? <XIcon size={13} className="shrink-0" /> : <span className="text-[11px] font-bold">?</span>}
                    <span>{isPresent === true ? 'Keldi' : isPresent === false ? "Yo'q" : '?'}</span>
                  </button>
                ) : (
                  <div className="flex items-center px-1.5" title={!isLessonDay ? "Bu kun guruh jadvalida dars kuni emas" : isCanceledDay ? "Dars bekor qilingan" : undefined}>
                    {isPresent === true ? (
                      <Check size={15} className="text-emerald-500" />
                    ) : isPresent === false ? (
                      <XIcon size={15} className="text-red-500" />
                    ) : (
                      <span className="text-[11px] font-bold text-[var(--text-muted)] opacity-30 select-none" title="Dars yo'q">-</span>
                    )}
                  </div>
                )}

                <StudentActionMenu
                  item={item}
                  onColor={handleColorChange}
                  onTransfer={handleOpenTransfer}
                  onDelete={handleDeleteStudent}
                  onToggleFreeze={handleToggleFreeze}
                  menuOpenId={menuOpenId}
                  setMenuOpenId={setMenuOpenId}
                />
              </div>
            </div>

            {/* 2-qator: Telefon + To'lov + Imtiyoz + Izoh (barchasi bitta ixcham qatorda) */}
            <div className="mt-1.5 pl-5 flex items-center gap-1.5 flex-wrap">
              {phoneInfo.href ? (
                <a
                  href={phoneInfo.href}
                  onClick={(e) => e.stopPropagation()}
                  title={`Qo'ng'iroq qilish: ${phoneInfo.display}`}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--bg-void)] border border-[var(--border-glass)] text-[11px] font-bold font-mono tracking-tight text-[var(--text-primary)] hover:border-[var(--gold)]/50 hover:text-[var(--gold)] active:scale-95 transition-all shrink-0"
                >
                  <Smartphone size={11} className="text-[var(--gold)] shrink-0" />
                  <span>{phoneInfo.display}</span>
                </a>
              ) : (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] text-[var(--text-muted)] font-bold font-mono opacity-60 shrink-0">
                  <Smartphone size={11} className="shrink-0" />
                  <span>{phoneInfo.display}</span>
                </span>
              )}

              {renderPaymentBadge(true)}
              {renderStatusBadge(true)}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setNoteModalStudent(item);
                }}
                title={trimmedNote || "Izoh yozish"}
                className={`inline-flex items-center gap-1 !px-2 !py-0.5 !rounded border text-left transition-all min-w-0 ${
                  trimmedNote
                    ? "max-w-full bg-[var(--gold-dim)] border-[var(--gold)]/35 text-[var(--text-primary)]"
                    : "ml-auto bg-[var(--bg-void)]/60 border-dashed border-[var(--border-glass)] text-[var(--text-muted)] hover:border-[var(--gold)]/50 hover:text-[var(--gold)] shrink-0"
                }`}
              >
                <StickyNote
                  size={11}
                  className={trimmedNote ? "text-[var(--gold)] shrink-0" : "text-[var(--text-muted)] shrink-0"}
                />
                <span className="text-[10px] font-semibold truncate">
                  {trimmedNote || "Izoh"}
                </span>
                {trimmedNote && <Pencil size={10} className="text-[var(--gold)] opacity-75 shrink-0" />}
              </button>
            </div>
          </div>
        );
      })}

      {studentToTransfer && (
        <StudentTransferModal
          isOpen={transferModalOpen}
          onClose={() => setTransferModalOpen(false)}
          student={studentToTransfer}
          currentGroupId={groupId}
          currentBranchId={currentBranchId}
          onTransferSuccess={handleTransferSuccess}
        />
      )}

      {noteModalStudent && (
        <StudentNoteModal
          key={`${noteModalStudent.id}-${selectedDate}`}
          student={noteModalStudent}
          lessonDate={selectedDate}
          onClose={() => setNoteModalStudent(null)}
          onSave={handleSaveNote}
        />
      )}
    </>
  );
}
