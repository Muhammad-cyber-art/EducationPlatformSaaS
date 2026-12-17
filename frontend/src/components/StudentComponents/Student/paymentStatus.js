/** To'lov holati bo'yicha UI klasslari */
export function getPaymentStatus(payment) {
    if (!payment) {
        return {
            key: 'unpaid',
            label: "Qarzdorlik",
            iconTone: 'red',
            badgeClass: 'bg-red-500/10 text-red-500 border-red-500/20',
            textClass: 'text-red-500',
            barClass: 'bg-red-500 w-1/12',
            ringClass: 'bg-red-500',
            shadowColor: '#ef444415',
        };
    }
    if (payment.is_paid) {
        return {
            key: 'paid',
            label: "To'langan",
            iconTone: 'emerald',
            badgeClass: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
            textClass: 'text-emerald-500',
            barClass: 'bg-emerald-500 w-full',
            ringClass: 'bg-emerald-500',
            shadowColor: '#10b98115',
        };
    }
    if (payment.is_partial) {
        const remaining = payment.remaining_amount ?? Math.max(
            0,
            Number(payment.amount || 0) - Number(payment.paid_amount || 0)
        );
        return {
            key: 'partial',
            label: "Bo'lib to'langan",
            iconTone: 'amber',
            badgeClass: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
            textClass: 'text-amber-400',
            barClass: 'bg-amber-500',
            ringClass: 'bg-amber-500',
            shadowColor: '#f59e0b15',
            paidAmount: Number(payment.paid_amount || 0),
            remainingAmount: remaining,
        };
    }
    return {
        key: 'unpaid',
        label: "Qarzdorlik",
        iconTone: 'red',
        badgeClass: 'bg-red-500/10 text-red-500 border-red-500/20',
        textClass: 'text-red-500',
        barClass: 'bg-red-500 w-1/12',
        ringClass: 'bg-red-500',
        shadowColor: '#ef444415',
    };
}

/**
 * Berilgan to'lov yoki sana joriy oyga tegishli ekanligini
 * brauzerning vaqt mintaqasi (timezone offset) dan qat'i nazar
 * 100% ishonchli aniqlash.
 * 
 * Django DateField qiymati "YYYY-MM-DD" (masalan "2026-10-01") formatida keladi.
 * JS new Date("2026-10-01") esa UTC midnight sifatida o'qilib, manfiy timezonelarda
 * (masalan GMT-3, GMT-5) oldingi oyning oxirgi kuniga aylanib qoladi.
 * Shu sababli string regex orqali solishtirish barcha timezonelarda xatosiz ishlaydi.
 */
export function isCurrentMonthPayment(paymentOrDateStr) {
    if (!paymentOrDateStr) return false;
    
    const monthVal = typeof paymentOrDateStr === 'object' 
        ? (paymentOrDateStr.month || paymentOrDateStr.date) 
        : paymentOrDateStr;

    if (!monthVal) return false;

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1; // 1 - 12

    if (typeof monthVal === 'string') {
        const match = monthVal.match(/^(\d{4})-(\d{2})/);
        if (match) {
            const y = parseInt(match[1], 10);
            const m = parseInt(match[2], 10);
            return y === currentYear && m === currentMonth;
        }
    }

    if (monthVal instanceof Date) {
        return monthVal.getFullYear() === currentYear && (monthVal.getMonth() + 1) === currentMonth;
    }

    return false;
}

const UZ_MONTHS_LONG = [
    "Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun",
    "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr",
];

const UZ_MONTHS_SHORT = [
    "YAN", "FEV", "MAR", "APR", "MAY", "IYUN",
    "IYUL", "AVG", "SEN", "OKT", "NOY", "DEK",
];

function extractYearMonth(dateVal) {
    if (!dateVal) return null;
    if (typeof dateVal === "string") {
        const m = dateVal.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?/);
        if (m) {
            const year = parseInt(m[1], 10);
            const month = parseInt(m[2], 10);
            const day = m[3] ? parseInt(m[3], 10) : 1;
            if (month >= 1 && month <= 12) return { year, month, day };
        }
    }
    const dt = new Date(dateVal);
    if (!Number.isNaN(dt.getTime())) {
        return { year: dt.getFullYear(), month: dt.getMonth() + 1, day: dt.getDate() };
    }
    return null;
}

export function formatUzMonth(dateVal) {
    const parsed = extractYearMonth(dateVal);
    if (!parsed) return "-";
    return `${UZ_MONTHS_LONG[parsed.month - 1]} ${parsed.year}`;
}

export function formatUzMonthShort(dateVal) {
    const parsed = extractYearMonth(dateVal);
    if (!parsed) return "--";
    return UZ_MONTHS_SHORT[parsed.month - 1];
}

export function formatUzDate(dateVal) {
    const parsed = extractYearMonth(dateVal);
    if (!parsed) return "-";
    const dd = String(parsed.day).padStart(2, "0");
    const mm = String(parsed.month).padStart(2, "0");
    return `${dd}.${mm}.${parsed.year}`;
}

export function formatUzs(val) {
    const num = Math.floor(Number(val) || 0);
    return `${num.toLocaleString()} UZS`;
}

