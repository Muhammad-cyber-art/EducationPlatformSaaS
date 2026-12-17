from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

from django.contrib.auth import get_user_model
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from archivebase.models import ArchivedStudent
from archivebase.services import move_student_to_archive, move_student_to_waiting_hall
from branches.models import Branch
from groups.models import Group, Student

User = get_user_model()
TASHKENT_TZ = ZoneInfo('Asia/Tashkent')


class StudentGrowthDynamicsTests(APITestCase):
    def setUp(self):
        self.branch1 = Branch.objects.create(name="Ochaqala")
        self.branch2 = Branch.objects.create(name="Filial02")

        self.super_admin = User.objects.create_user(username="super", password="pw", role="super_admin")
        self.admin1 = User.objects.create_user(username="admin1", password="pw", role="admin", branch=self.branch1)
        self.mentor1 = User.objects.create_user(username="mentor1", password="pw", role="mentor", branch=self.branch1)

        self.group1 = Group.objects.create(name="IELTS Pro", branch=self.branch1, monthly_price=500000)
        self.group2 = Group.objects.create(name="Kids English", branch=self.branch2, monthly_price=300000)

        self.today = timezone.localdate()
        self.yesterday = self.today - timedelta(days=1)

        # Joined today (Branch 1)
        self.st1 = Student.objects.create(full_name="Ali Valiyev", phone="901112233", group=self.group1)
        # Joined yesterday (Branch 1)
        self.st2 = Student.objects.create(full_name="Dilnoza Karimova", phone="904445566", group=self.group1)
        Student.objects.filter(pk=self.st2.pk).update(
            joined_at=datetime.combine(self.yesterday, datetime.min.time().replace(hour=10), tzinfo=TASHKENT_TZ)
        )
        # Joined in Branch 2 (must not leak into Branch 1)
        self.st_b2 = Student.objects.create(full_name="Bobur Branch2", phone="907778899", group=self.group2)

        # Archived today (Branch 1)
        st_arch = Student.objects.create(full_name="Sardor Ketgan", phone="909990011", group=self.group1)
        self.arch_rec = move_student_to_archive(st_arch, self.super_admin, reason="O'qishni tugatdi")

        # Waiting hall yesterday (Branch 1)
        st_wh = Student.objects.create(full_name="Madina Kutish", phone="903332211", group=self.group1)
        self.wh_rec = move_student_to_waiting_hall(st_wh, self.admin1, reason="Jadval to'g'ri kelmadi", branch=self.branch1)
        ArchivedStudent.objects.filter(pk=self.wh_rec.pk).update(
            archived_at=datetime.combine(self.yesterday, datetime.min.time().replace(hour=15), tzinfo=TASHKENT_TZ)
        )

    def test_monthly_and_daily_totals_match_and_respect_branch(self):
        self.client.force_authenticate(user=self.super_admin)
        url = reverse("student-growth-statistics")

        monthly_res = self.client.get(url, {"branch_id": self.branch1.id})
        self.assertEqual(monthly_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(monthly_res.data), 6)

        cur_month_key = self.today.strftime("%Y-%m")
        cur_month_entry = next(item for item in monthly_res.data if item["month"] == cur_month_key)

        daily_res = self.client.get(url, {
            "branch_id": self.branch1.id,
            "granularity": "daily",
            "month": cur_month_key,
        })
        self.assertEqual(daily_res.status_code, status.HTTP_200_OK)
        self.assertEqual(daily_res.data["granularity"], "daily")

        daily_items = daily_res.data["items"]
        self.assertEqual(sum(x["Kelganlar"] for x in daily_items), cur_month_entry["Kelganlar"])
        self.assertEqual(sum(x["Ketganlar"] for x in daily_items), cur_month_entry["Ketganlar"])

        today_item = next(x for x in daily_items if x["date"] == self.today.isoformat())
        self.assertEqual(today_item["Kelganlar"], 1)
        self.assertEqual(today_item["Ketganlar"], 1)

        if self.yesterday.month == self.today.month:
            yest_item = next(x for x in daily_items if x["date"] == self.yesterday.isoformat())
            self.assertEqual(yest_item["Kelganlar"], 1)
            self.assertEqual(yest_item["Ketganlar"], 1)

    def test_tashkent_midnight_boundary_bucketing(self):
        # 00:30 Tashkent is 19:30 UTC previous day — must bucket under local Tashkent date!
        self.client.force_authenticate(user=self.super_admin)
        first_of_month = self.today.replace(day=1)
        local_midnight_plus_30 = datetime.combine(
            first_of_month, datetime.min.time().replace(minute=30), tzinfo=TASHKENT_TZ
        )
        Student.objects.filter(pk=self.st1.pk).update(joined_at=local_midnight_plus_30)

        url = reverse("student-growth-statistics")
        res = self.client.get(url, {
            "branch_id": self.branch1.id,
            "granularity": "daily",
            "month": first_of_month.strftime("%Y-%m"),
        })
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        day1 = next(x for x in res.data["items"] if x["date"] == first_of_month.isoformat())
        self.assertGreaterEqual(day1["Kelganlar"], 1)

    def test_growth_students_drilldown_joined_and_left(self):
        self.client.force_authenticate(user=self.super_admin)
        url = reverse("student-growth-students")

        # Day drill-down: joined today
        res_joined = self.client.get(url, {
            "branch_id": self.branch1.id,
            "period_type": "day",
            "period": self.today.isoformat(),
            "metric": "joined",
        })
        self.assertEqual(res_joined.status_code, status.HTTP_200_OK)
        self.assertEqual(res_joined.data["joined_count"], 1)
        self.assertEqual(res_joined.data["left_count"], 1)
        self.assertEqual(res_joined.data["results"][0]["full_name"], "Ali Valiyev")
        self.assertEqual(res_joined.data["results"][0]["group_name"], "IELTS Pro")

        # Day drill-down: left today
        res_left = self.client.get(url, {
            "branch_id": self.branch1.id,
            "period_type": "day",
            "period": self.today.isoformat(),
            "metric": "left",
        })
        self.assertEqual(res_left.status_code, status.HTTP_200_OK)
        self.assertEqual(res_left.data["results"][0]["full_name"], "Sardor Ketgan")
        self.assertEqual(res_left.data["results"][0]["phone"], "909990011")
        self.assertEqual(res_left.data["results"][0]["reason"], "O'qishni tugatdi")
        self.assertFalse(res_left.data["results"][0]["is_waiting_hall"])

        # Search filter on waiting hall left student
        res_search = self.client.get(url, {
            "branch_id": self.branch1.id,
            "period_type": "day",
            "period": self.yesterday.isoformat(),
            "metric": "left",
            "search": "Madina",
        })
        self.assertEqual(res_search.status_code, status.HTTP_200_OK)
        self.assertEqual(res_search.data["count"], 1)
        self.assertTrue(res_search.data["results"][0]["is_waiting_hall"])
        self.assertEqual(res_search.data["results"][0]["reason"], "Jadval to'g'ri kelmadi")

    def test_rbac_branch_scoping(self):
        stats_url = reverse("student-growth-statistics")
        students_url = reverse("student-growth-students")

        # Mentor cannot access
        self.client.force_authenticate(user=self.mentor1)
        self.assertEqual(self.client.get(stats_url).status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(
            self.client.get(students_url, {"period_type": "day", "period": self.today.isoformat()}).status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Admin can access own branch, forbidden on branch2
        self.client.force_authenticate(user=self.admin1)
        self.assertEqual(
            self.client.get(stats_url, {"branch_id": self.branch1.id}).status_code,
            status.HTTP_200_OK,
        )
        self.assertEqual(
            self.client.get(stats_url, {"branch_id": self.branch2.id}).status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.get(
                students_url,
                {"branch_id": self.branch2.id, "period_type": "day", "period": self.today.isoformat()},
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_invalid_params_return_400(self):
        self.client.force_authenticate(user=self.super_admin)
        stats_url = reverse("student-growth-statistics")
        students_url = reverse("student-growth-students")

        self.assertEqual(self.client.get(stats_url, {"granularity": "hourly"}).status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(self.client.get(stats_url, {"granularity": "daily", "month": "bad"}).status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            self.client.get(students_url, {"period_type": "range", "start_date": "2026-12-15", "end_date": "2026-12-01"}).status_code,
            status.HTTP_400_BAD_REQUEST,
        )
