from datetime import timedelta
from io import BytesIO

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse
from django.utils import timezone
from openpyxl import load_workbook
from rest_framework.test import APIClient

from branches.models import Branch
from groups.models import Group, GroupEnrollment, Student
from groups.services import unenroll_student_from_group
from homework_attends.models import Attendance
from homework_attends.services import get_monthly_attendance_data


class GroupReportMembershipTests(TestCase):
    def setUp(self):
        self.today = timezone.localdate()
        self.user = get_user_model().objects.create_user(username='report-owner', role='super_admin')
        self.branch = Branch.objects.create(name='Report branch')
        self.group = Group.objects.create(name='Report group', branch=self.branch, custom_days=list(range(7)))
        self.other = Group.objects.create(name='Other group', branch=self.branch)
        self.current = Student.objects.create(full_name='Current member', group=self.group)
        self.removed = Student.objects.create(full_name='Removed member', group=self.group)
        GroupEnrollment.objects.create(student=self.removed, group=self.other)
        for student in (self.current, self.removed):
            Attendance.objects.create(student=student, group=self.group, date=self.today,
                                      is_present=True, marked_by=self.user)
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def report(self, **extra):
        return self.client.get(reverse('attendance-monthly-report'), {
            'group_id': self.group.pk, 'year': self.today.year, 'month': self.today.month, **extra,
        })

    def test_unenrolled_student_with_attendance_and_another_group_is_absent_from_json_and_excel(self):
        unenroll_student_from_group(self.group, self.removed.pk, self.user)
        response = self.report()
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual([row['student_id'] for row in response.data['data']], [self.current.pk])
        response = self.report(export='excel')
        self.assertEqual(response.status_code, 200)
        workbook = load_workbook(BytesIO(response.content))
        values = [value for row in workbook.active.iter_rows(values_only=True) for value in row]
        self.assertIn(self.current.full_name, values)
        self.assertNotIn(self.removed.full_name, values)
        self.assertTrue(Attendance.objects.filter(student=self.removed, group=self.group).exists())
        self.assertTrue(self.removed.enrollments.filter(group=self.other, is_active=True).exists())

    def test_stale_primary_group_and_attendance_cannot_restore_inactive_enrollment(self):
        self.removed.enrollments.filter(group=self.group).update(is_active=False, left_at=None)
        response = self.report()
        self.assertEqual(response.status_code, 200)
        self.assertEqual([row['student_id'] for row in response.data['data']], [self.current.pk])

    def test_left_at_excludes_even_an_inconsistently_active_enrollment(self):
        self.removed.enrollments.filter(group=self.group).update(left_at=timezone.now(), is_active=True)
        self.assertEqual([s.pk for s in get_monthly_attendance_data(self.group, self.today.month, self.today.year)[1]], [self.current.pk])

    def test_inactive_and_archived_students_are_excluded_but_frozen_members_remain(self):
        self.current.enrollments.update(is_frozen=True, frozen_at=timezone.now())
        for field in ('is_active', 'is_archived'):
            with self.subTest(field=field):
                Student.objects.filter(pk=self.removed.pk).update(is_active=field != 'is_active', is_archived=field == 'is_archived')
                response = self.report()
                self.assertEqual([row['student_id'] for row in response.data['data']], [self.current.pk])
                self.assertTrue(response.data['data'][0]['is_frozen'])

    def test_legacy_member_without_enrollment_is_included_but_attendance_only_student_is_not(self):
        self.current.enrollments.filter(group=self.group).delete()
        self.removed.enrollments.filter(group=self.group).delete()
        # Enrollment deletion synchronizes the legacy FK; recreate a genuine
        # pre-enrollment legacy row without invoking Student.save().
        Student.objects.filter(pk=self.current.pk).update(group=self.group)
        Student.objects.filter(pk=self.removed.pk).update(group=self.other)
        response = self.report()
        self.assertEqual([row['student_id'] for row in response.data['data']], [self.current.pk])

    def test_removed_members_remain_excluded_in_past_group_reports_without_deleting_history(self):
        past = self.today.replace(day=1) - timedelta(days=1)
        joined = timezone.now() - timedelta(days=90)
        self.current.enrollments.update(joined_at=joined)
        self.removed.enrollments.filter(group=self.group).update(joined_at=joined, is_active=False, left_at=timezone.now())
        Attendance.objects.create(student=self.removed, group=self.group, date=past, is_present=True, marked_by=self.user)
        _, students, data = get_monthly_attendance_data(self.group, past.month, past.year)
        self.assertEqual([student.pk for student in students], [self.current.pk])
        self.assertNotIn(self.removed.pk, data)
        self.assertTrue(Attendance.objects.filter(student=self.removed, date=past).exists())
