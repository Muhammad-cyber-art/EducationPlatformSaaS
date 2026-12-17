import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
    MessageSquare, Activity, Users, ZoomIn, ZoomOut, RotateCcw,
    ChevronLeft, ChevronRight, Loader2, MousePointerClick, UserPlus, UserMinus
} from 'lucide-react';
import {
    PieChart as RechartsPieChart, Pie as RechartsPie, Cell as RechartsCell,
    XAxis as RechartsXAxis, YAxis as RechartsYAxis, CartesianGrid as RechartsCartesianGrid,
    Tooltip as RechartsTooltip, ResponsiveContainer as RechartsResponsiveContainer,
    AreaChart as RechartsAreaChart, Area as RechartsArea
} from 'recharts';
import api from '../../../tokenUpdater/updater';
import GrowthStudentsModal from './GrowthStudentsModal';

export const BotConnectionsChart = ({ botStats }) => {
    const data = [
        { name: 'Ulangan', value: Number(botStats?.total_bot_users || 0), color: '#b8860b' },
        { name: 'Ulanmagan', value: Number(botStats?.unregistered_students || 0), color: '#ef4444' },
    ];

    return (
        <div className="lux-card p-3 md:p-4 flex flex-col items-center">
            <div className="w-full flex items-center gap-2 mb-2">
                <MessageSquare size={14} className="text-[var(--gold)]" />
                <h3 className="text-[10px] font-black text-[var(--text-primary)] capitalize tracking-widest">Bot Ulanmalari</h3>
            </div>

            <div className="w-full h-[160px] md:h-[200px]">
                <RechartsResponsiveContainer width="100%" height="100%">
                    <RechartsPieChart margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
                        <RechartsPie
                            data={data}
                            cx="50%"
                            cy="50%"
                            innerRadius="50%"
                            outerRadius="80%"
                            paddingAngle={2}
                            dataKey="value"
                            stroke="none"
                        >
                            {data.map((entry, index) => (
                                <RechartsCell key={`cell-${index}`} fill={entry.color} />
                            ))}
                        </RechartsPie>
                        <RechartsTooltip
                            contentStyle={{
                                backgroundColor: 'var(--bg-void)',
                                border: '1px solid var(--border-glass)',
                                borderRadius: '8px',
                                fontSize: '11px'
                            }}
                            itemStyle={{ fontWeight: 'bold' }}
                            labelStyle={{ color: 'var(--text-muted)', fontWeight: 'bold' }}
                        />
                    </RechartsPieChart>
                </RechartsResponsiveContainer>
            </div>

            <div className="flex flex-wrap justify-center gap-3 mt-1 w-full">
                {data.map((item, index) => (
                    <div key={index} className="flex items-center gap-1">
                        <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: item.color }} />
                        <span className="text-[9px] font-black text-[var(--text-muted)]">{item.name}: {item.value}</span>
                    </div>
                ))}
            </div>
        </div>
    );
};

export const AbsenteesChart = ({ stats }) => {
    const data = [
        { name: 'Keldi', value: Number((stats?.attendance_today?.total || 0) - (stats?.attendance_today?.absent || 0)) },
        { name: 'Kelmadi', value: Number(stats?.attendance_today?.absent || 0) },
    ];

    return (
        <div className="lux-card p-3 md:p-4 flex flex-col items-center">
            <div className="w-full flex items-center gap-2 mb-2">
                <Activity size={14} className="text-red-500" />
                <h3 className="text-[10px] font-black text-[var(--text-primary)] capitalize tracking-widest">Bugungi Davomat</h3>
            </div>

            <div className="w-full h-[160px] md:h-[200px]">
                <RechartsResponsiveContainer width="100%" height="100%">
                    <RechartsPieChart margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
                        <RechartsPie
                            data={data}
                            cx="50%"
                            cy="50%"
                            innerRadius="50%"
                            outerRadius="80%"
                            paddingAngle={2}
                            dataKey="value"
                            stroke="none"
                        >
                            <RechartsCell fill="#22c55e" />
                            <RechartsCell fill="#ef4444" />
                        </RechartsPie>
                        <RechartsTooltip
                            contentStyle={{
                                backgroundColor: 'var(--bg-void)',
                                border: '1px solid var(--border-glass)',
                                borderRadius: '8px',
                                fontSize: '11px'
                            }}
                            itemStyle={{ fontWeight: 'bold' }}
                            labelStyle={{ color: 'var(--text-muted)', fontWeight: 'bold' }}
                        />
                    </RechartsPieChart>
                </RechartsResponsiveContainer>
            </div>

            <div className="flex flex-wrap justify-center gap-3 mt-1 w-full">
                <div className="flex items-center gap-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span className="text-[9px] font-black text-[var(--text-muted)]">Keldi: {data[0].value}</span>
                </div>
                <div className="flex items-center gap-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
                    <span className="text-[9px] font-black text-[var(--text-muted)]">Kelmadi: {data[1].value}</span>
                </div>
            </div>
        </div>
    );
};


const MIN_DAILY_SPAN = 5;
const MAX_DAILY_SPAN = 62;
const HOVER_WHEEL_DWELL_MS = 220;

const CustomGrowthTooltip = ({ active, payload, isDaily, onSelectMetric }) => {
    if (!active || !payload || payload.length === 0) return null;
    const row = payload[0]?.payload;
    if (!row) return null;

    const title = isDaily ? (row.full_label || row.name) : row.name;
    const joined = Number(row.Kelganlar || 0);
    const left = Number(row.Ketganlar || 0);

    return (
        <div
            className="rounded-xl border border-[var(--border-glass)] bg-[var(--bg-void)]/95 backdrop-blur-md p-3 shadow-2xl min-w-[175px] space-y-2"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
        >
            <div className="text-[11px] font-black text-[var(--text-primary)] border-b border-[var(--border-glass)] pb-1.5 flex items-center justify-between gap-2">
                <span>{title}</span>
                <span className="text-[9px] text-[var(--gold)] uppercase tracking-wider">
                    {isDaily ? 'Kunlik' : 'Oylik'}
                </span>
            </div>

            <div className="space-y-1.5">
                <button
                    type="button"
                    onClick={() => onSelectMetric(row, 'joined')}
                    className="w-full flex items-center justify-between gap-3 px-2 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 text-xs font-bold transition-all cursor-pointer"
                >
                    <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        Kelganlar
                    </span>
                    <span className="font-mono font-black underline decoration-dotted">{joined}</span>
                </button>

                <button
                    type="button"
                    onClick={() => onSelectMetric(row, 'left')}
                    className="w-full flex items-center justify-between gap-3 px-2 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 text-xs font-bold transition-all cursor-pointer"
                >
                    <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-rose-500" />
                        Ketganlar
                    </span>
                    <span className="font-mono font-black underline decoration-dotted">{left}</span>
                </button>
            </div>

            <p className="text-[9px] text-[var(--text-muted)] font-semibold flex items-center gap-1 pt-0.5">
                <MousePointerClick size={10} className="text-[var(--gold)]" />
                Raqam ustiga bosing — ro'yxat ochiladi
            </p>
        </div>
    );
};

export const StudentGrowthChart = ({ data, branchId }) => {
    const [mode, setMode] = useState('monthly'); // 'monthly' | 'daily'
    const [hasActivatedDaily, setHasActivatedDaily] = useState(false);
    const [focusMonth, setFocusMonth] = useState(null);
    const [windowRange, setWindowRange] = useState(null); // { start: idx, end: idx }
    const [drilldownSelection, setDrilldownSelection] = useState(null);

    const chartContainerRef = useRef(null);
    const hoverEnterTimeRef = useRef(0);
    const hoveredRowRef = useRef(null);
    const dragStateRef = useRef({ active: false, startX: 0, startRange: null, moved: false });
    const pinchDistRef = useRef(null);

    // Lazy-loaded daily data: ONLY fetched after user zooms in!
    const {
        data: dailyResponse,
        isFetching: dailyFetching,
        isError: dailyError,
    } = useQuery({
        queryKey: ['growth-statistics-daily', branchId],
        queryFn: () =>
            api.get('/groups/students/growth_statistics/', {
                params: { branch_id: branchId, granularity: 'daily' },
            }).then((res) => res.data),
        enabled: hasActivatedDaily && Boolean(branchId),
        staleTime: 1000 * 60 * 5,
    });

    const dailyItems = useMemo(() => dailyResponse?.items || [], [dailyResponse]);

    const computeMonthRange = useCallback((items, targetMonth) => {
        if (!items || items.length === 0) return null;
        if (targetMonth) {
            let firstIdx = -1;
            let lastIdx = -1;
            items.forEach((it, i) => {
                if (it.month === targetMonth) {
                    if (firstIdx === -1) firstIdx = i;
                    lastIdx = i;
                }
            });
            if (firstIdx !== -1) {
                return { start: firstIdx, end: lastIdx };
            }
        }
        const end = items.length - 1;
        const start = Math.max(0, end - 30);
        return { start, end };
    }, []);

    const effectiveRange = useMemo(() => {
        if (mode !== 'daily' || dailyItems.length === 0) return null;
        if (windowRange) return windowRange;
        const targetMonth = focusMonth
            || (Array.isArray(data) && data.length > 0 ? data[data.length - 1].month : null);
        return computeMonthRange(dailyItems, targetMonth);
    }, [mode, dailyItems, windowRange, focusMonth, data, computeMonthRange]);

    const visibleData = useMemo(() => {
        if (mode === 'monthly') {
            return Array.isArray(data) ? data : [];
        }
        if (dailyItems.length === 0 || !effectiveRange) return [];
        return dailyItems.slice(effectiveRange.start, effectiveRange.end + 1);
    }, [mode, data, dailyItems, effectiveRange]);

    const visibleTotals = useMemo(() => {
        return visibleData.reduce(
            (acc, row) => ({
                joined: acc.joined + Number(row.Kelganlar || 0),
                left: acc.left + Number(row.Ketganlar || 0),
            }),
            { joined: 0, left: 0 }
        );
    }, [visibleData]);

    const openDrilldownForRow = useCallback((row, metric) => {
        if (!row) return;
        const chosenMetric = metric || (Number(row.Kelganlar || 0) === 0 && Number(row.Ketganlar || 0) > 0 ? 'left' : 'joined');
        if (row.date) {
            setDrilldownSelection({
                periodType: 'day',
                period: row.date,
                label: row.full_label || row.name,
                initialMetric: chosenMetric,
            });
        } else if (row.month) {
            setDrilldownSelection({
                periodType: 'month',
                period: row.month,
                label: row.name,
                initialMetric: chosenMetric,
            });
        }
    }, []);

    const openDrilldownForVisibleRange = useCallback((metric) => {
        if (!visibleData || visibleData.length === 0) return;
        if (mode === 'daily') {
            const first = visibleData[0];
            const last = visibleData[visibleData.length - 1];
            setDrilldownSelection({
                periodType: 'range',
                startDate: first.date,
                endDate: last.date,
                label: `${first.name} — ${last.full_label || last.name}`,
                initialMetric: metric,
            });
        } else {
            const monthsWithMonth = visibleData.filter((d) => d.month);
            if (monthsWithMonth.length === 0) return;
            const firstMonth = monthsWithMonth[0].month;
            const lastItem = monthsWithMonth[monthsWithMonth.length - 1];
            const [y, m] = lastItem.month.split('-').map(Number);
            const lastDay = new Date(y, m, 0).getDate();
            setDrilldownSelection({
                periodType: 'range',
                startDate: `${firstMonth}-01`,
                endDate: `${lastItem.month}-${String(lastDay).padStart(2, '0')}`,
                label: `${monthsWithMonth[0].name} — ${lastItem.name}`,
                initialMetric: metric,
            });
        }
    }, [visibleData, mode]);

    const zoomIn = useCallback((focusRow = null) => {
        const anchor = focusRow || hoveredRowRef.current;
        if (mode === 'monthly') {
            const fallbackMonth = Array.isArray(data) && data.length > 0 ? data[data.length - 1].month : null;
            const targetMonth = anchor?.month || fallbackMonth;
            setFocusMonth(targetMonth);
            setHasActivatedDaily(true);
            setMode('daily');
            if (dailyItems.length > 0) {
                setWindowRange(computeMonthRange(dailyItems, targetMonth));
            }
            return;
        }

        if (dailyItems.length === 0 || !effectiveRange) return;
        const current = effectiveRange;
        const curLen = current.end - current.start + 1;
        if (curLen <= MIN_DAILY_SPAN) return;

        const nextLen = Math.max(MIN_DAILY_SPAN, Math.round(curLen * 0.62));
        let centerIdx = Math.floor((current.start + current.end) / 2);
        if (anchor?.date) {
            const foundIdx = dailyItems.findIndex((it) => it.date === anchor.date);
            if (foundIdx !== -1) centerIdx = foundIdx;
        }

        const half = Math.floor(nextLen / 2);
        let start = Math.max(0, centerIdx - half);
        let end = start + nextLen - 1;
        if (end >= dailyItems.length) {
            end = dailyItems.length - 1;
            start = Math.max(0, end - nextLen + 1);
        }
        setWindowRange({ start, end });
    }, [mode, data, dailyItems, effectiveRange, computeMonthRange]);

    const zoomOut = useCallback(() => {
        if (mode === 'monthly') return;
        if (dailyItems.length === 0 || !effectiveRange) {
            setMode('monthly');
            setWindowRange(null);
            setFocusMonth(null);
            return;
        }
        const curLen = effectiveRange.end - effectiveRange.start + 1;
        const nextLen = Math.round(curLen * 1.6);
        if (curLen >= MAX_DAILY_SPAN || nextLen > Math.min(MAX_DAILY_SPAN, dailyItems.length)) {
            setMode('monthly');
            setWindowRange(null);
            setFocusMonth(null);
            return;
        }
        const centerIdx = Math.floor((effectiveRange.start + effectiveRange.end) / 2);
        const half = Math.floor(nextLen / 2);
        let start = Math.max(0, centerIdx - half);
        let end = start + nextLen - 1;
        if (end >= dailyItems.length) {
            end = dailyItems.length - 1;
            start = Math.max(0, end - nextLen + 1);
        }
        setWindowRange({ start, end });
    }, [mode, dailyItems, effectiveRange]);

    const resetToMonthly = useCallback(() => {
        setMode('monthly');
        setWindowRange(null);
        setFocusMonth(null);
    }, []);

    const panDaily = useCallback((direction) => {
        if (mode !== 'daily' || dailyItems.length === 0 || !effectiveRange) return;
        const span = effectiveRange.end - effectiveRange.start + 1;
        const step = Math.max(1, Math.floor(span * 0.5)) * direction;
        let nextStart = effectiveRange.start + step;
        let nextEnd = effectiveRange.end + step;
        if (nextStart < 0) {
            nextStart = 0;
            nextEnd = Math.min(dailyItems.length - 1, span - 1);
        }
        if (nextEnd >= dailyItems.length) {
            nextEnd = dailyItems.length - 1;
            nextStart = Math.max(0, nextEnd - span + 1);
        }
        setWindowRange({ start: nextStart, end: nextEnd });
    }, [mode, dailyItems.length, effectiveRange]);

    // Non-passive wheel listener so hover+zoom works smoothly without trapping page scroll
    useEffect(() => {
        const el = chartContainerRef.current;
        if (!el) return;

        const onWheel = (e) => {
            const isPinchOrCtrl = e.ctrlKey || e.metaKey;
            const hoveredLongEnough = Date.now() - hoverEnterTimeRef.current >= HOVER_WHEEL_DWELL_MS;
            if (!isPinchOrCtrl && !hoveredLongEnough) return;

            if (e.deltaY < 0) {
                e.preventDefault();
                zoomIn();
            } else if (e.deltaY > 0 && mode === 'daily') {
                e.preventDefault();
                zoomOut();
            }
        };

        el.addEventListener('wheel', onWheel, { passive: false });
        return () => el.removeEventListener('wheel', onWheel);
    }, [mode, zoomIn, zoomOut]);

    // Touch pinch-to-zoom support
    const handleTouchStart = (e) => {
        if (e.touches.length === 2) {
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            pinchDistRef.current = Math.hypot(dx, dy);
        }
    };

    const handleTouchMove = (e) => {
        if (e.touches.length === 2 && pinchDistRef.current) {
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            const dist = Math.hypot(dx, dy);
            const delta = dist - pinchDistRef.current;
            if (Math.abs(delta) > 28) {
                if (delta > 0) zoomIn();
                else zoomOut();
                pinchDistRef.current = dist;
            }
        }
    };

    const handleTouchEnd = () => {
        pinchDistRef.current = null;
    };

    // Mouse drag panning in daily mode
    const handlePointerDown = (e) => {
        if (mode !== 'daily' || !effectiveRange) return;
        dragStateRef.current = {
            active: true,
            startX: e.clientX,
            startRange: { ...effectiveRange },
            moved: false,
        };
    };

    const handlePointerMove = (e) => {
        const drag = dragStateRef.current;
        if (!drag.active || mode !== 'daily' || !drag.startRange || dailyItems.length === 0) return;
        const dx = e.clientX - drag.startX;
        if (Math.abs(dx) > 6) drag.moved = true;
        if (!drag.moved) return;

        const width = chartContainerRef.current?.clientWidth || 600;
        const span = drag.startRange.end - drag.startRange.start + 1;
        const dayShift = Math.round((-dx / width) * span);
        let nextStart = drag.startRange.start + dayShift;
        let nextEnd = drag.startRange.end + dayShift;
        if (nextStart < 0) {
            nextStart = 0;
            nextEnd = Math.min(dailyItems.length - 1, span - 1);
        }
        if (nextEnd >= dailyItems.length) {
            nextEnd = dailyItems.length - 1;
            nextStart = Math.max(0, nextEnd - span + 1);
        }
        setWindowRange({ start: nextStart, end: nextEnd });
    };

    const handlePointerUp = () => {
        setTimeout(() => {
            dragStateRef.current.active = false;
            dragStateRef.current.moved = false;
        }, 0);
    };

    const renderClickablePointLabel = (metric, color) => (props) => {
        const { x, y, value, index } = props;
        const row = visibleData[index];
        if (!value || Number(value) <= 0 || !row) return null;
        // Avoid overlapping labels when joined & left both > 0 at same spot
        const dy = metric === 'joined' ? -10 : 14;
        return (
            <text
                x={x}
                y={y + dy}
                fill={color}
                fontSize={10}
                fontWeight={800}
                textAnchor="middle"
                className="cursor-pointer select-none hover:underline"
                style={{ pointerEvents: 'auto' }}
                onClick={(e) => {
                    e.stopPropagation();
                    openDrilldownForRow(row, metric);
                }}
            >
                {value}
            </text>
        );
    };

    const renderActiveDot = (metric, color) => (props) => {
        const { cx, cy, payload } = props;
        if (cx == null || cy == null || !payload) return null;
        return (
            <circle
                cx={cx}
                cy={cy}
                r={5.5}
                fill={color}
                stroke="var(--bg-void)"
                strokeWidth={2}
                className="cursor-pointer"
                onClick={(e) => {
                    e.stopPropagation();
                    openDrilldownForRow(payload, metric);
                }}
            />
        );
    };

    const canPanLeft = mode === 'daily' && effectiveRange && effectiveRange.start > 0;
    const canPanRight = mode === 'daily' && effectiveRange && effectiveRange.end < dailyItems.length - 1;

    const periodBadgeText = useMemo(() => {
        if (mode === 'monthly') return 'Oylik (6 oy)';
        if (visibleData.length === 0) return 'Kunlik';
        const first = visibleData[0];
        const last = visibleData[visibleData.length - 1];
        return `${first.name} — ${last.name} (${visibleData.length} kun)`;
    }, [mode, visibleData]);

    return (
        <>
            <div className="lux-card p-3 md:p-5 flex flex-col gap-3">
                {/* Header Row */}
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2 flex-wrap">
                        <Users size={15} className="text-[var(--gold)]" />
                        <h3 className="text-[11px] font-black text-[var(--text-primary)] capitalize tracking-widest">
                            O'quvchilar Dinamikasi
                        </h3>
                        <span className="px-2 py-0.5 rounded-full bg-[var(--gold-dim)] border border-[var(--gold)]/20 text-[9px] font-black text-[var(--gold)] tracking-wider">
                            {periodBadgeText}
                        </span>
                        {dailyFetching && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--gold)]">
                                <Loader2 size={12} className="animate-spin" /> Yuklanmoqda...
                            </span>
                        )}
                    </div>

                    {/* Interactive Summary Stats & Zoom Controls */}
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => openDrilldownForVisibleRange('joined')}
                            title="Kelgan o'quvchilar ro'yxatini ko'rish"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-400 text-[10px] font-black transition-all cursor-pointer active:scale-95"
                        >
                            <UserPlus size={11} />
                            <span>Kelganlar:</span>
                            <span className="font-mono underline decoration-dotted">{visibleTotals.joined}</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => openDrilldownForVisibleRange('left')}
                            title="Ketgan o'quvchilar ro'yxatini ko'rish"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-400 text-[10px] font-black transition-all cursor-pointer active:scale-95"
                        >
                            <UserMinus size={11} />
                            <span>Ketganlar:</span>
                            <span className="font-mono underline decoration-dotted">{visibleTotals.left}</span>
                        </button>

                        <div className="flex items-center gap-1 bg-[var(--bg-void)]/70 border border-[var(--border-glass)] rounded-lg p-0.5">
                            {mode === 'daily' && (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => panDaily(-1)}
                                        disabled={!canPanLeft}
                                        title="Oldingi kunlar"
                                        className="p-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--gold)] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                                    >
                                        <ChevronLeft size={13} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => panDaily(1)}
                                        disabled={!canPanRight}
                                        title="Keyingi kunlar"
                                        className="p-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--gold)] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                                    >
                                        <ChevronRight size={13} />
                                    </button>
                                </>
                            )}

                            <button
                                type="button"
                                onClick={() => zoomIn()}
                                title="Yaqinlashtirish (Kunlik ko'rinish)"
                                className="p-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--gold)] hover:bg-[var(--gold-dim)] transition-colors"
                            >
                                <ZoomIn size={13} />
                            </button>
                            <button
                                type="button"
                                onClick={zoomOut}
                                disabled={mode === 'monthly'}
                                title="Uzoqlashtirish"
                                className="p-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--gold)] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                            >
                                <ZoomOut size={13} />
                            </button>
                            {mode === 'daily' && (
                                <button
                                    type="button"
                                    onClick={resetToMonthly}
                                    title="Oylik ko'rinishga qaytish"
                                    className="px-1.5 py-0.5 rounded-md text-[9px] font-black text-[var(--gold)] hover:bg-[var(--gold-dim)] inline-flex items-center gap-1 transition-colors"
                                >
                                    <RotateCcw size={11} />
                                    <span>Oylik</span>
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Chart Canvas */}
                <div
                    ref={chartContainerRef}
                    onMouseEnter={() => { hoverEnterTimeRef.current = Date.now(); }}
                    onMouseLeave={() => { hoveredRowRef.current = null; handlePointerUp(); }}
                    onMouseDown={handlePointerDown}
                    onMouseMove={handlePointerMove}
                    onMouseUp={handlePointerUp}
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleTouchEnd}
                    className={`w-full h-[220px] md:h-[260px] select-none relative ${
                        mode === 'daily' ? 'cursor-grab active:cursor-grabbing' : ''
                    }`}
                >
                    {dailyError && mode === 'daily' ? (
                        <div className="h-full flex flex-col items-center justify-center gap-2 border border-dashed border-rose-500/30 rounded-xl">
                            <p className="text-xs font-bold text-rose-400">Kunlik dinamikani yuklab bo'lmadi</p>
                            <button
                                type="button"
                                onClick={resetToMonthly}
                                className="px-3 py-1.5 rounded-lg bg-[var(--bg-panel)] border border-[var(--border-glass)] text-[10px] font-bold text-[var(--gold)]"
                            >
                                Oylik ko'rinishga qaytish
                            </button>
                        </div>
                    ) : visibleData && visibleData.length > 0 ? (
                        <RechartsResponsiveContainer width="100%" height="100%">
                            <RechartsAreaChart
                                data={visibleData}
                                margin={{ top: 18, right: 12, left: -20, bottom: 4 }}
                                onMouseMove={(state) => {
                                    if (state?.activePayload && state.activePayload.length > 0) {
                                        hoveredRowRef.current = state.activePayload[0].payload;
                                    }
                                }}
                                onClick={(state) => {
                                    if (dragStateRef.current.moved) return;
                                    const row = state?.activePayload?.[0]?.payload;
                                    if (row) openDrilldownForRow(row);
                                }}
                            >
                                <defs>
                                    <linearGradient id="colorKelganlar" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#22c55e" stopOpacity={0.32} />
                                        <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                                    </linearGradient>
                                    <linearGradient id="colorKetganlar" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <RechartsXAxis
                                    dataKey="name"
                                    tick={{ fontSize: 9, fill: 'var(--text-muted)' }}
                                    axisLine={false}
                                    tickLine={false}
                                    minTickGap={mode === 'daily' ? 14 : 6}
                                />
                                <RechartsYAxis
                                    allowDecimals={false}
                                    tick={{ fontSize: 9, fill: 'var(--text-muted)' }}
                                    axisLine={false}
                                    tickLine={false}
                                />
                                <RechartsCartesianGrid strokeDasharray="3 3" stroke="var(--border-glass)" vertical={false} />
                                <RechartsTooltip
                                    wrapperStyle={{ pointerEvents: 'auto', zIndex: 40 }}
                                    content={
                                        <CustomGrowthTooltip
                                            isDaily={mode === 'daily'}
                                            onSelectMetric={(row, metric) => openDrilldownForRow(row, metric)}
                                        />
                                    }
                                />
                                <RechartsArea
                                    type="monotone"
                                    dataKey="Kelganlar"
                                    stroke="#22c55e"
                                    fillOpacity={1}
                                    fill="url(#colorKelganlar)"
                                    strokeWidth={2}
                                    dot={mode === 'daily' && visibleData.length <= 35 ? { r: 2.5, fill: '#22c55e', strokeWidth: 0 } : false}
                                    activeDot={renderActiveDot('joined', '#22c55e')}
                                    label={visibleData.length <= 35 ? renderClickablePointLabel('joined', '#4ade80') : false}
                                    isAnimationActive={false}
                                />
                                <RechartsArea
                                    type="monotone"
                                    dataKey="Ketganlar"
                                    stroke="#ef4444"
                                    fillOpacity={1}
                                    fill="url(#colorKetganlar)"
                                    strokeWidth={2}
                                    dot={mode === 'daily' && visibleData.length <= 35 ? { r: 2.5, fill: '#ef4444', strokeWidth: 0 } : false}
                                    activeDot={renderActiveDot('left', '#ef4444')}
                                    label={visibleData.length <= 35 ? renderClickablePointLabel('left', '#f87171') : false}
                                    isAnimationActive={false}
                                />
                            </RechartsAreaChart>
                        </RechartsResponsiveContainer>
                    ) : (
                        <div className="h-full flex items-center justify-center border border-dashed border-[var(--border-glass)] rounded-xl">
                            <p className="text-[9px] text-[var(--text-muted)] font-black capitalize tracking-widest">
                                {dailyFetching ? "Kunlik ma'lumotlar yuklanmoqda..." : "Ma'lumot topilmadi"}
                            </p>
                        </div>
                    )}
                </div>

                {/* Subtle Footer Hint */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[9px] text-[var(--text-muted)] font-semibold pt-1 border-t border-[var(--border-glass)]/60">
                    <span>
                        {mode === 'monthly'
                            ? "Kunlik dinamika uchun grafik ustida yaqinlashtiring (scroll / pinch / +)"
                            : "Surish uchun grafikni torting yoki < > tugmalaridan foydalaning; uzoqlashtirish oylikka qaytaradi"}
                    </span>
                    <span className="text-[var(--gold)]">
                        Batafsil ro'yxat uchun raqamlar yoki nuqta ustiga bosing
                    </span>
                </div>
            </div>

            <GrowthStudentsModal
                isOpen={Boolean(drilldownSelection)}
                onClose={() => setDrilldownSelection(null)}
                branchId={branchId}
                selection={drilldownSelection}
            />
        </>
    );
};
