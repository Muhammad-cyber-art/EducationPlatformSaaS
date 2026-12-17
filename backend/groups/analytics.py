"""O'quvchilar dinamikasi (oylik/kunlik statistika va drill-down ro'yxat) servislari."""
from collections import Counter
from datetime import date, datetime, time, timedelta
import calendar

from django.db.models import Q
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from archivebase.models import ArchivedStudent
from branches.models import Branch
from permissions.scopes import allowed_branch_ids
from .models import Student


UZ_MONTHS = {
    1: 'Yan', 2: 'Fev', 3: 'Mar', 4: 'Apr', 5: 'May', 6: 'Iyun',
    7: 'Iyul', 8: 'Avg', 9: 'Sen', 10: 'Okt', 11: 'Noy', 12: 'Dek',
}

UZ_MONTHS_FULL = {
    1: 'Yanvar', 2: 'Fevral', 3: 'Mart', 4: 'Aprel', 5: 'May', 6: 'Iyun',
    7: 'Iyul', 8: 'Avgust', 9: 'Sentabr', 10: 'Oktabr', 11: 'Noyabr', 12: 'Dekabr',
}


def _parse_int(value, name, min_val=None, max_val=None, default=None):
    if value in (None, ''):
        return default
    try:
        parsed = int(value)
    except (TypeError, ValueError):
        raise ValidationError({name: f"Noto'g'ri {name} qiymati."})
    if min_val is not None and parsed < min_val:
        parsed = min_val
    if max_val is not None and parsed > max_val:
        parsed = max_val
    return parsed


def _parse_month(month_str):
    try:
        dt = datetime.strptime(str(month_str).strip(), '%Y-%m')
        return dt.year, dt.month
    except (TypeError, ValueError):
        raise ValidationError({'month': "Oy formati 'YYYY-MM' bo'lishi kerak."})


def _parse_date(date_str, field_name='date'):
    try:
        return datetime.strptime(str(date_str).strip(), '%Y-%m-%d').date()
    except (TypeError, ValueError):
        raise ValidationError({field_name: "Sana formati 'YYYY-MM-DD' bo'lishi kerak."})


def _local_dt_range(start_date: date, end_date: date):
    tz = timezone.get_current_timezone()
    start_dt = timezone.make_aware(datetime.combine(start_date, time.min), tz)
    end_dt = timezone.make_aware(datetime.combine(end_date + timedelta(days=1), time.min), tz)
    return start_dt, end_dt


def _shift_month(year: int, month: int, delta: int) -> tuple[int, int]:
    total = year * 12 + (month - 1) + delta
    new_year, zero_month = divmod(total, 12)
    return new_year, zero_month + 1


def _month_bounds(year: int, month: int) -> tuple[date, date]:
    last_day = calendar.monthrange(year, month)[1]
    return date(year, month, 1), date(year, month, last_day)


def _scoped_querysets(user, branch_id_raw=None):
    """Foydalanuvchi roli va filial ruxsatiga ko'ra Student va ArchivedStudent querysetlarini qaytaradi."""
    if not user or not user.is_authenticated:
        raise PermissionDenied("Autentifikatsiya talab qilinadi.")

    is_super = getattr(user, 'is_superuser', False) or getattr(user, 'role', None) == 'super_admin'
    role = getattr(user, 'role', None)

    if not is_super and role != 'admin':
        raise PermissionDenied("O'quvchilar dinamikasini ko'rish huquqi yo'q.")

    branch_id = _parse_int(branch_id_raw, 'branch_id', min_val=1)
    joined_qs = Student.objects.all()
    archived_qs = ArchivedStudent.objects.all()

    if is_super:
        if branch_id is None:
            return joined_qs, archived_qs
        target_branch_ids = [branch_id]
    else:
        allowed = allowed_branch_ids(user)
        if branch_id is not None:
            if branch_id not in allowed:
                raise PermissionDenied("Ushbu filial statistikasiga ruxsat yo'q.")
            target_branch_ids = [branch_id]
        else:
            target_branch_ids = list(allowed)
            if not target_branch_ids:
                return joined_qs.none(), archived_qs.none()

    joined_qs = joined_qs.filter(branch_id__in=target_branch_ids)
    branch_names = list(Branch.objects.filter(pk__in=target_branch_ids).values_list('name', flat=True))
    no_id = Q(metadata__branch_id__isnull=True) | Q(metadata__branch_id=None)
    no_branch = Q(metadata__branch__isnull=True) | Q(metadata__branch=None)
    archived_filter = Q(metadata__branch_id__in=target_branch_ids) | (no_id & Q(metadata__branch__in=target_branch_ids))
    if branch_names:
        archived_filter |= (no_id & no_branch & Q(branch_name__in=branch_names))
    archived_qs = archived_qs.filter(archived_filter)
    return joined_qs, archived_qs


def _bucket_counts(joined_qs, archived_qs, start_date: date, end_date: date):
    start_dt, end_dt = _local_dt_range(start_date, end_date)
    joined_dates = Counter(
        timezone.localdate(dt)
        for dt in joined_qs.filter(joined_at__gte=start_dt, joined_at__lt=end_dt).values_list('joined_at', flat=True)
        if dt is not None
    )
    left_dates = Counter(
        timezone.localdate(dt)
        for dt in archived_qs.filter(archived_at__gte=start_dt, archived_at__lt=end_dt).values_list('archived_at', flat=True)
        if dt is not None
    )
    return joined_dates, left_dates


def get_growth_statistics(user, branch_id_raw=None, granularity='monthly', months_raw=None, month_str=None):
    """Oylik (default) yoki kunlik o'quvchilar dinamikasini hisoblaydi."""
    if granularity not in ('monthly', 'daily'):
        raise ValidationError({'granularity': "granularity faqat 'monthly' yoki 'daily' bo'lishi mumkin."})

    months_count = _parse_int(months_raw, 'months', min_val=1, max_val=12, default=6)
    joined_qs, archived_qs = _scoped_querysets(user, branch_id_raw)
    today = timezone.localdate()

    if granularity == 'monthly':
        start_y, start_m = _shift_month(today.year, today.month, -(months_count - 1))
        start_date = date(start_y, start_m, 1)
        end_date = today

        joined_daily, left_daily = _bucket_counts(joined_qs, archived_qs, start_date, end_date)
        joined_monthly = Counter()
        left_monthly = Counter()
        for d, cnt in joined_daily.items():
            joined_monthly[(d.year, d.month)] += cnt
        for d, cnt in left_daily.items():
            left_monthly[(d.year, d.month)] += cnt

        data = []
        for offset in range(-(months_count - 1), 1):
            y, m = _shift_month(today.year, today.month, offset)
            data.append({
                'name': f"{UZ_MONTHS[m]} {y}",
                'month': f"{y:04d}-{m:02d}",
                'Kelganlar': joined_monthly[(y, m)],
                'Ketganlar': left_monthly[(y, m)],
            })
        return data

    # Daily granularity
    if month_str:
        y, m = _parse_month(month_str)
        start_date, month_end = _month_bounds(y, m)
        end_date = min(month_end, today) if start_date <= today else month_end
    else:
        start_y, start_m = _shift_month(today.year, today.month, -(months_count - 1))
        start_date = date(start_y, start_m, 1)
        end_date = today

    if end_date < start_date:
        return {
            'granularity': 'daily',
            'start_date': start_date.isoformat(),
            'end_date': end_date.isoformat(),
            'items': [],
        }

    joined_daily, left_daily = _bucket_counts(joined_qs, archived_qs, start_date, end_date)
    items = []
    cur = start_date
    while cur <= end_date:
        items.append({
            'date': cur.isoformat(),
            'name': f"{cur.day} {UZ_MONTHS[cur.month]}",
            'full_label': f"{cur.day} {UZ_MONTHS_FULL[cur.month]} {cur.year}",
            'month': f"{cur.year:04d}-{cur.month:02d}",
            'Kelganlar': joined_daily[cur],
            'Ketganlar': left_daily[cur],
        })
        cur += timedelta(days=1)

    return {
        'granularity': 'daily',
        'start_date': start_date.isoformat(),
        'end_date': end_date.isoformat(),
        'items': items,
    }


def _resolve_period_bounds(period_type: str, period_str: str = None, start_str: str = None, end_str: str = None):
    today = timezone.localdate()
    if period_type == 'day':
        target_day = _parse_date(period_str, 'period')
        return target_day, target_day, target_day.isoformat()
    if period_type == 'month':
        y, m = _parse_month(period_str)
        start_date, month_end = _month_bounds(y, m)
        end_date = min(month_end, today) if start_date <= today else month_end
        return start_date, end_date, f"{y:04d}-{m:02d}"
    if period_type == 'range':
        start_date = _parse_date(start_str, 'start_date')
        end_date = _parse_date(end_str, 'end_date')
        if end_date < start_date:
            raise ValidationError({'end_date': "Tugash sanasi boshlanish sanasidan kichik bo'lmasligi kerak."})
        if (end_date - start_date).days > 370:
            raise ValidationError({'end_date': "Oraliq 370 kundan oshmasligi kerak."})
        return start_date, end_date, f"{start_date.isoformat()}..{end_date.isoformat()}"
    raise ValidationError({'period_type': "period_type faqat 'month', 'day' yoki 'range' bo'lishi mumkin."})


def get_growth_students(
    user,
    *,
    branch_id_raw=None,
    period_type='month',
    period_str=None,
    start_str=None,
    end_str=None,
    metric='joined',
    search='',
    page_raw=1,
    page_size_raw=20,
):
    """Tanlangan oy/kun/oraliq uchun aniq kelgan yoki ketgan o'quvchilar ro'yxatini qaytaradi."""
    if metric not in ('joined', 'left'):
        raise ValidationError({'metric': "metric faqat 'joined' yoki 'left' bo'lishi mumkin."})

    start_date, end_date, normalized_period = _resolve_period_bounds(period_type, period_str, start_str, end_str)
    page = _parse_int(page_raw, 'page', min_val=1, default=1)
    page_size = _parse_int(page_size_raw, 'page_size', min_val=1, max_val=100, default=20)

    joined_qs, archived_qs = _scoped_querysets(user, branch_id_raw)
    start_dt, end_dt = _local_dt_range(start_date, end_date)

    period_joined_qs = joined_qs.filter(joined_at__gte=start_dt, joined_at__lt=end_dt)
    period_left_qs = archived_qs.filter(archived_at__gte=start_dt, archived_at__lt=end_dt)

    joined_count = period_joined_qs.count()
    left_count = period_left_qs.count()

    search_term = (search or '').strip()
    results = []

    if metric == 'joined':
        qs = period_joined_qs.select_related('group', 'branch').prefetch_related('enrollments__group').order_by('-joined_at', '-id')
        if search_term:
            qs = qs.filter(
                Q(full_name__icontains=search_term)
                | Q(phone__icontains=search_term)
                | Q(group__name__icontains=search_term)
                | Q(enrollments__group__name__icontains=search_term)
            ).distinct()
        total = qs.count()
        offset = (page - 1) * page_size
        rows = list(qs[offset:offset + page_size])
        for st in rows:
            active_groups = [
                enr.group.name
                for enr in st.enrollments.all()
                if enr.is_active and enr.group_id and enr.group
            ]
            if not active_groups and st.group:
                active_groups = [st.group.name]
            results.append({
                'id': st.id,
                'full_name': st.full_name,
                'phone': st.phone or '',
                'group_name': ', '.join(dict.fromkeys(active_groups)) or 'Guruhsiz',
                'branch_name': st.branch.name if st.branch else '',
                'status': st.status,
                'status_label': st.get_status_display(),
                'event_date': timezone.localtime(st.joined_at).isoformat() if st.joined_at else None,
                'reason': None,
                'is_waiting_hall': False,
                'actor_name': None,
                'is_archived': False,
            })
    else:
        qs = period_left_qs.select_related('archived_by').order_by('-archived_at', '-id')
        if search_term:
            qs = qs.filter(
                Q(full_name__icontains=search_term)
                | Q(last_group_name__icontains=search_term)
                | Q(metadata__phone__icontains=search_term)
                | Q(reason__icontains=search_term)
            )
        total = qs.count()
        offset = (page - 1) * page_size
        rows = list(qs[offset:offset + page_size])
        for arch in rows:
            meta = arch.metadata if isinstance(arch.metadata, dict) else {}
            raw_reason = arch.reason or ''
            is_waiting = raw_reason.startswith('[WAITING_HALL]')
            clean_reason = raw_reason.replace('[WAITING_HALL]', '', 1).strip() if is_waiting else raw_reason
            actor = arch.archived_by
            actor_name = (actor.get_full_name() or actor.username) if actor else None
            results.append({
                'id': arch.id,
                'original_id': arch.original_id,
                'full_name': arch.full_name,
                'phone': meta.get('phone') or '',
                'group_name': arch.last_group_name or 'Guruhsiz',
                'branch_name': arch.branch_name or '',
                'status': meta.get('status') or 'archived',
                'status_label': 'Kutish zali' if is_waiting else 'Arxivlangan',
                'event_date': timezone.localtime(arch.archived_at).isoformat() if arch.archived_at else None,
                'reason': clean_reason or None,
                'is_waiting_hall': is_waiting,
                'actor_name': actor_name,
                'is_archived': True,
            })

    return {
        'period_type': period_type,
        'period': normalized_period,
        'start_date': start_date.isoformat(),
        'end_date': end_date.isoformat(),
        'metric': metric,
        'joined_count': joined_count,
        'left_count': left_count,
        'count': total,
        'page': page,
        'page_size': page_size,
        'has_next': (offset + len(rows)) < total,
        'results': results,
    }
