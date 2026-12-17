import { useEffect, useRef, useReducer, useMemo, useState, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import api from "../../tokenUpdater/updater";
import toast from "react-hot-toast";

// Hooks
import { useCurrentBranch } from "../Authorized/useBranchId";
import { useGroupDetails } from "./GroupDetails/useGroupDetails";
import { useAttendance } from "./GroupDetails/useAttendance";
import { normalizeCustomDays, formatDaysDisplay, isGroupLessonDate } from "../../utils/scheduleUtils";

// Sub-components
import GroupHeader from "./GroupDetails/GroupHeader";
import GroupSidebar from "./GroupDetails/GroupSidebar";
import GroupEditForm from "./GroupDetails/GroupEditForm";
import AttendanceSection from "./GroupDetails/AttendanceSection";

// Modals
import AddMentorModal from "./assextramentor";
import SendMessageModal from "../Common/SendMessageModal";
import GroupTransferModal from "./GroupDetails/GroupTransferModal";

const initialUIState = {
  error: "",
  isAddMentorModalOpen: false,
  isMessageModalOpen: false,
  isEditing: false,
  editData: {},
  showMenu: false,
  isGroupTransferModalOpen: false,
  activeAddMentor: null,
  selectedDate: new Date().toLocaleDateString('sv-SE'),
  markedStudents: JSON.parse(localStorage.getItem('marked_students') || '{}'),
  studentSearch: ""
};

function uiReducer(state, action) {
  switch (action.type) {
    case "SET_FIELD":
      return { ...state, [action.field]: action.value };
    case "START_EDITING":
      return { ...state, isEditing: true, editData: action.payload, showMenu: false };
    case "UPDATE_EDIT_DATA":
      return { ...state, editData: { ...state.editData, ...action.payload } };
    case "TOGGLE_MARK": {
      const newMarked = { ...state.markedStudents };
      if (newMarked[action.payload]) delete newMarked[action.payload];
      else newMarked[action.payload] = true;
      localStorage.setItem('marked_students', JSON.stringify(newMarked));
      return { ...state, markedStudents: newMarked };
    }
    case "CLEAR_MARKS":
      localStorage.removeItem('marked_students');
      return { ...state, markedStudents: {} };
    case "SELECT_ALL_MARKS": {
      const allMarked = {};
      action.payload.forEach(s => { allMarked[s.id] = true; });
      localStorage.setItem('marked_students', JSON.stringify(allMarked));
      return { ...state, markedStudents: allMarked };
    }
    default:
      return state;
  }
}

export default function GroupDetailPage() {
  const { group_id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const branchID = useCurrentBranch();
  const todayStr = new Date().toLocaleDateString('sv-SE');
  const todayObj = new Date();

  // Oy navigatsiyasi uchun state
  const [selectedMonth, setSelectedMonth] = useState(todayObj.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(todayObj.getFullYear());
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem("group_sidebar_collapsed") === "true";
    } catch {
      return false;
    }
  });

  const handleToggleSidebar = useCallback(() => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("group_sidebar_collapsed", String(next));
      } catch {
        // Ignore storage quota / privacy mode errors
      }
      return next;
    });
  }, []);

  const [uiState, uiDispatch] = useReducer(uiReducer, {
    ...initialUIState,
    selectedDate: todayStr
  });

  const {
    isAddMentorModalOpen, isEditing, editData, showMenu, selectedDate, studentSearch
  } = uiState;

  // Data & Permissions
  const { groupinfo, groupStudents, lessonDates, botStats, permissions, userData, isGroupError } = useGroupDetails(group_id, selectedMonth, selectedYear);
  const {
    attendanceData, attendanceStudents, mergedAttendanceForDate, isAttendanceConfirmed,
    handleLocalAttendanceChange, handleConfirmAttendance, refetchAttends
  } = useAttendance(group_id, selectedDate, groupStudents, userData);

  // Business Logic Handlers
  const handleUpdate = async () => {
    try {
      const cleanCustomDays = normalizeCustomDays(
        editData.custom_days,
        editData.days || groupinfo?.days
      );
      const cleanPrice =
        editData.monthly_price !== undefined &&
        editData.monthly_price !== null &&
        editData.monthly_price !== ""
          ? String(editData.monthly_price).replace(/,/g, "").trim()
          : "0";

      const mentor_id =
        editData.mentor_id !== undefined &&
        editData.mentor_id !== null &&
        editData.mentor_id !== ""
          ? Number(editData.mentor_id)
          : editData.mentor?.id
          ? Number(editData.mentor.id)
          : null;

      const effectiveBranchId =
        editData.branch_id ||
        groupinfo?.branch?.id ||
        groupinfo?.branch_id ||
        branchID;

      const payload = {
        name: (editData.name || groupinfo?.name || "").trim(),
        subject: (editData.subject || "").trim(),
        group_type: editData.group_type || "standard",
        monthly_price: cleanPrice,
        color: (editData.color || "#ffffff").trim(),
        branch_id: effectiveBranchId ? Number(effectiveBranchId) : undefined,
        mentor_id: mentor_id || null,
        custom_days: cleanCustomDays,
        dars_kunlari: formatDaysDisplay(cleanCustomDays, false),
        dars_vaqti: (editData.dars_vaqti || "").trim(),
        start_date: editData.start_date ? editData.start_date : null,
        description: (editData.description || "").trim(),
      };

      const response = await api.patch(`/groups/groups/${group_id}/`, payload);
      queryClient.invalidateQueries({ queryKey: ["group-detail"] });
      queryClient.invalidateQueries({ queryKey: ["group-lesson-dates"] });
      queryClient.invalidateQueries({ queryKey: ["groups"] });
      queryClient.invalidateQueries({ queryKey: ["group-students"] });
      queryClient.invalidateQueries({ queryKey: ["cashier-desk"] });
      uiDispatch({ type: "SET_FIELD", field: "isEditing", value: false });
      const billing = response.data?.billing_update;
      toast.success(billing
        ? `Guruh saqlandi. Joriy oyda ${billing.updated_count} ta hisob yangilandi.`
        : "Muvaffaqiyatli saqlandi.");
      if (billing?.unmatched_count > 0) {
        const names = (billing.unmatched_students || []).slice(0, 3).map(student => student.student_name).join(', ');
        toast(`${billing.unmatched_count} ta hisobning narx asosi aniqlanmadi${names ? `: ${names}` : ''}. Ularni alohida tekshiring.`, { icon: 'ℹ️', duration: 8000 });
      }
    } catch (err) {
      let errorMsg = "Xatolik yuz berdi.";
      if (err.response?.data) {
        const d = err.response.data;
        if (typeof d === "string") {
          errorMsg = d;
        } else if (d.detail) {
          errorMsg = d.detail;
        } else if (typeof d === "object") {
          const firstKey = Object.keys(d)[0];
          const firstVal = d[firstKey];
          if (Array.isArray(firstVal)) {
            errorMsg = `${firstKey}: ${firstVal[0]}`;
          } else if (typeof firstVal === "string") {
            errorMsg = `${firstKey}: ${firstVal}`;
          }
        }
      }
      toast.error(errorMsg);
    }
  };

  const handleRemoveMentor = async (mentorId) => {
    if (!confirm("Olib tashlamoqchimisiz?")) return;
    try {
      await api.post(`/groups/groups/${group_id}/remove-additional-mentor/`, { mentor_id: mentorId });
      queryClient.invalidateQueries(['group-detail', group_id]);
      toast.success("Mentor olib tashlandi.");
    } catch (err) { toast.error("Xatolik yuz berdi."); }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/groups/groups/${group_id}/`);
      toast.success("Guruh arxivlandi.");
      navigate(-1);
    } catch (err) { toast.error("Xatolik yuz berdi."); }
  };

  const handleGroupTransferSuccess = async () => {
    queryClient.invalidateQueries(['group-detail', group_id]);
    queryClient.invalidateQueries(['groups']); // Invalidate all group list queries
    queryClient.invalidateQueries(['nested_groups']);
  };

  const handleDownloadMonthlyReport = async () => {
    try {
      toast.loading("Yuklanmoqda...", { id: 'dl' });
      const res = await api.get(`homework_attends/attendances/monthly-report/?group_id=${group_id}&month=${selectedMonth}&year=${selectedYear}&export=excel`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `davomat_${groupinfo.name}_${selectedYear}_${String(selectedMonth).padStart(2, '0')}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success("Hisobot yuklab olindi", { id: 'dl' });
    } catch (err) {
      const msg = err.response?.data?.detail || err.message || "Xatolik yuz berdi";
      toast.error(msg, { id: 'dl' });
    }
  };

  const { data: mentorsRaw } = useQuery({
    queryKey: ['mentors-list-simple', groupinfo?.branch?.id || groupinfo?.branch_id],
    queryFn: () => {
      const b_id = groupinfo?.branch?.id || groupinfo?.branch_id;
      return api.get(`/groups/mentors/${b_id ? `?branch_id=${b_id}` : ''}`).then(res => res.data);
    },
    enabled: !!groupinfo?.id,
    staleTime: 1000 * 60 * 10,
  });
  const mentors = mentorsRaw?.results || mentorsRaw || [];

  const { data: homeworkRaw } = useQuery({
    queryKey: ['homeworks', group_id],
    queryFn: () => api.get(`/homework_attends/homeworks/?group_id=${group_id}`).then(res => res.data),
    enabled: !!group_id && !!userData.id && permissions.canSeeHomework,
  });
  const homework = homeworkRaw?.results || homeworkRaw || [];

  const { data: mockTestsRaw } = useQuery({
    queryKey: ['mock-tests', group_id],
    queryFn: () => api.get(`/homework_attends/mock-tests/?group_id=${group_id}`).then(res => res.data),
    enabled: !!group_id && !!userData.id && permissions.canSeeHomework,
  });
  const mockTests = mockTestsRaw?.results || mockTestsRaw || [];

  const isCurrentMonth = selectedMonth === todayObj.getMonth() + 1 && selectedYear === todayObj.getFullYear();

  const handlePrevMonth = useCallback(() => {
    setSelectedMonth(prev => {
      if (prev === 1) {
        setSelectedYear(y => y - 1);
        return 12;
      }
      return prev - 1;
    });
  }, [setSelectedMonth, setSelectedYear]);

  const handleNextMonth = useCallback(() => {
    const now = new Date();
    setSelectedMonth(prev => {
      const nextMonth = prev === 12 ? 1 : prev + 1;
      const nextYear = prev === 12 ? selectedYear + 1 : selectedYear;
      // Joriy oydan keyinga o'tishni oldini olish
      if (nextYear > now.getFullYear() || (nextYear === now.getFullYear() && nextMonth > now.getMonth() + 1)) {
        return prev;
      }
      if (prev === 12) setSelectedYear(nextYear);
      return nextMonth;
    });
  }, [selectedYear, setSelectedMonth, setSelectedYear]);

  const handleGoToCurrentMonth = useCallback(() => {
    const now = new Date();
    setSelectedMonth(now.getMonth() + 1);
    setSelectedYear(now.getFullYear());
  }, [setSelectedMonth, setSelectedYear]);

  // Dars kuni ekanligini mukammal tekshirish
  const checkIsLessonDay = useCallback((dateStr) => {
    return isGroupLessonDate(dateStr, groupinfo);
  }, [groupinfo]);

  const availableDates = useMemo(() => {
    if (!lessonDates || lessonDates.length === 0) {
      // Faqat bugun haqiqatdan ham dars kuni bo'lsa bugunni chiqaramiz
      return isCurrentMonth && checkIsLessonDay(todayStr) ? [todayStr] : [];
    }
    let dates = [...lessonDates];
    // Faqat bugun haqiqiy dars kuni bo'lsa va ro'yxatda bo'lmasa qo'shamiz
    if (isCurrentMonth && checkIsLessonDay(todayStr) && !dates.includes(todayStr)) {
      dates = [todayStr, ...dates];
    }
    // Barcha oylarda sanalar bir xil mantiqda — eng yangi dars sanalari birinchi (kamayish tartibida) ko'rsatiladi
    dates.sort((a, b) => b.localeCompare(a));
    return dates;
  }, [lessonDates, todayStr, isCurrentMonth, checkIsLessonDay]);

  // Oy o'zgarganda selectedDate'ni moslash
  useEffect(() => {
    if (availableDates.length > 0 && !availableDates.includes(selectedDate)) {
      const targetDate = (isCurrentMonth && availableDates.includes(todayStr))
        ? todayStr
        : availableDates[0];
      uiDispatch({ type: "SET_FIELD", field: "selectedDate", value: targetDate });
    }
  }, [availableDates, selectedDate, isCurrentMonth, todayStr]);

  const filteredStudents = useMemo(() => {
    const search = studentSearch.trim().toLowerCase();
    const sorted = [...attendanceStudents].sort((a, b) => (a.full_name || "").localeCompare(b.full_name || ""));
    if (!search) return sorted;
    return sorted.filter(s => (s.full_name || "").toLowerCase().includes(search) || (s.phone || "").includes(search));
  }, [attendanceStudents, studentSearch]);

  const isGroupLogicActive = groupinfo.computed_status === 'active';

  // User talabi: Faqat bugun uchun davomat. 
  // Senior fix: Yarim tunda ishlayotgan mentorlar uchun tungi 4 gacha kechagi kunni ham ruxsat beramiz.
  const now = new Date();
  const currentHour = now.getHours();
  const todayStr_actual = now.toLocaleDateString('sv-SE');
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toLocaleDateString('sv-SE');

  const isAdmin = userData?.role === 'super_admin' || userData?.role === 'admin';

  // Oxirgi 3 ta dars: backenddan kelgan aniq sanalar (oy chegaralaridan qat'i nazar) yoki joriy oydagi fallback
  const last3EditableDates = useMemo(() => {
    if (Array.isArray(groupinfo?.last_3_lesson_dates) && groupinfo.last_3_lesson_dates.length > 0) {
      return groupinfo.last_3_lesson_dates;
    }
    if (!lessonDates) return [];
    const pastDates = lessonDates.filter(d => d <= todayStr_actual);
    return pastDates.sort((a, b) => b.localeCompare(a)).slice(0, 3);
  }, [groupinfo?.last_3_lesson_dates, lessonDates, todayStr_actual]);

  const isCanceledDay = Boolean(Array.isArray(groupinfo?.canceled_lesson_dates) && groupinfo.canceled_lesson_dates.includes(selectedDate));

  const isLessonDay = useMemo(() => {
    return checkIsLessonDay(selectedDate);
  }, [checkIsLessonDay, selectedDate]);

  const oneMonthAgo = new Date();
  oneMonthAgo.setDate(oneMonthAgo.getDate() - 30);
  const oneMonthAgoStr = oneMonthAgo.toLocaleDateString('sv-SE');

  // Mentorlar va Adminlar uchun oxirgi 3 ta o'tilgan dars yoki bugungi dars davomatini tahrirlash huquqi
  // To'liq davomat huquqiga ega adminlar va super adminlar uchun oxirgi 1 oylik davomatni tahrirlash huquqi
  // Dars kuni bo'lmaganda yoki bekor qilinganda davomat olish butunlay cheklanadi
  const canEditAttendance = isLessonDay && !isCanceledDay && permissions.canTakeAttendance && isGroupLogicActive && (
    selectedDate === todayStr_actual ||
    (currentHour < 4 && selectedDate === yesterdayStr) ||
    last3EditableDates.includes(selectedDate) ||
    (permissions.hasFullAttendance && selectedDate >= oneMonthAgoStr && selectedDate <= todayStr_actual)
  );




  if (isGroupError) return <div className="p-10 text-red-500">Guruh ma'lumotlarini yuklashda xatolik!</div>;

  return (
    <div className="w-full max-w-full overflow-x-hidden p-2.5 sm:p-6 space-y-5 sm:space-y-6 animate-lux-fade pb-24 md:pb-20">
      <GroupHeader
        {...{ isEditing, editData, groupinfo, showMenu, isGroupLogicActive, navigate, uiDispatch, handleDelete }}
        branchID={branchID.currentBranchId}
        {...permissions}
      />

      {isEditing ? (
        <GroupEditForm {...{ editData, mentors, uiDispatch, handleUpdate }} />
      ) : (
        <div className="flex flex-col xl:flex-row items-stretch xl:items-start gap-4 lg:gap-6 min-w-0">
          <GroupSidebar
            {...{ groupinfo, botStats, isGroupLogicActive, uiDispatch, handleRemoveMentor, handleDownloadMonthlyReport }}
            primaryColor={groupinfo.color || '#b8860b'}
            isCollapsed={isSidebarCollapsed}
            onToggleCollapse={handleToggleSidebar}
            {...permissions}
          />

          <div className="flex-1 w-full min-w-0 space-y-6 transition-all duration-300">
            <AttendanceSection
              {...{
                group_id, groupinfo, groupStudents, filteredStudents, selectedDate, availableDates, lessonDates,
                attendanceData, isAttendanceConfirmed, canEditAttendance, isGroupLogicActive,
                isEditing, studentSearch, markedStudents: uiState.markedStudents, mergedAttendanceForDate,
                uiDispatch, handleConfirmAttendance, handleLocalAttendanceChange, refetchAttends, queryClient,
                canTakeAttendance: permissions.canTakeAttendance,
                selectedMonth, selectedYear, isCurrentMonth,
                onPrevMonth: handlePrevMonth, onNextMonth: handleNextMonth, onGoToCurrentMonth: handleGoToCurrentMonth
              }}

              branchID={branchID.currentBranchId}
            />
          </div>
        </div>
      )}

      {/* Modals */}
      {uiState.isMessageModalOpen && !isEditing && (
        <SendMessageModal isOpen={true} onClose={() => uiDispatch({ type: "SET_FIELD", field: "isMessageModalOpen", value: false })} groupId={group_id} />
      )}
      {isAddMentorModalOpen && (
        <AddMentorModal 
          isOpen={true} 
          onClose={() => uiDispatch({ type: "SET_FIELD", field: "isAddMentorModalOpen", value: false })} 
          groupId={group_id} 
          branchId={groupinfo?.branch?.id || groupinfo?.branch_id}
          currentMentors={groupinfo.additional_mentors || []} 
        />
      )}
      {uiState.isGroupTransferModalOpen && (
        <GroupTransferModal 
          isOpen={true} 
          onClose={() => uiDispatch({ type: "SET_FIELD", field: "isGroupTransferModalOpen", value: false })} 
          groupinfo={groupinfo}
          onSuccess={handleGroupTransferSuccess}
        />
      )}
    </div>
  );
}
