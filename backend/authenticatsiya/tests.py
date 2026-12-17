from django.test import TestCase
from django.contrib.auth import get_user_model
from branches.models import Branch
from authenticatsiya.models import BranchAccess
from rest_framework.test import APITestCase
from rest_framework import status
from django.urls import reverse

User = get_user_model()

class AuthModelTests(TestCase):
    def setUp(self):
        self.branch = Branch.objects.create(name="Test Branch")
        self.super_admin = User.objects.create_user(
            username='superadmin',
            password='password123',
            role='super_admin'
        )
        self.admin = User.objects.create_user(
            username='adminuser',
            password='password123',
            role='admin',
            branch=self.branch
        )
        self.mentor = User.objects.create_user(
            username='mentoruser',
            password='password123',
            role='mentor',
            branch=self.branch
        )

    def test_user_roles(self):
        """Test user role methods"""
        self.assertTrue(self.super_admin.is_super_admin())
        self.assertTrue(self.admin.is_admin())
        self.assertTrue(self.mentor.is_mentor())
        
        self.assertFalse(self.admin.is_super_admin())
        self.assertFalse(self.mentor.is_admin())

    def test_branch_access(self):
        """Test BranchAccess creation and unique constraint"""
        access = BranchAccess.objects.create(
            user=self.mentor,
            branch=self.branch,
            access_level='view',
            granted_by=self.super_admin
        )
        self.assertEqual(str(access), f"mentoruser → Test Branch (view)")
        
        # Test unique constraint
        with self.assertRaises(Exception):
            BranchAccess.objects.create(
                user=self.mentor,
                branch=self.branch,
                access_level='edit'
            )

class AuthAPITests(APITestCase):
    def setUp(self):
        self.branch = Branch.objects.create(name="Tashkent")
        self.branch2 = Branch.objects.create(name="Samarkand")
        
        self.super_admin = User.objects.create_user(
            username='superadmin', password='password123', role='super_admin'
        )
        self.admin = User.objects.create_user(
            username='admin1', password='password123', role='admin', branch=self.branch
        )
        self.mentor = User.objects.create_user(
            username='mentor1', password='password123', role='mentor', branch=self.branch
        )
        
        # Give admin access to branch2
        BranchAccess.objects.create(user=self.admin, branch=self.branch2, access_level='admin', granted_by=self.super_admin)

    def test_login(self):
        url = reverse('login')
        data = {'username': 'admin1', 'password': 'password123'}
        response = self.client.post(url, data)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)

    def test_register_permissions(self):
        # Login as admin
        self.client.force_authenticate(user=self.admin)
        url = reverse('user-list') # router basename='user'
        
        # Admin trying to create another admin (should fail)
        data = {
            'username': 'newadmin',
            'password': 'password123',
            'role': 'admin',
            'branch_id': self.branch.id
        }
        response = self.client.post(url, data)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        
        # Admin creating mentor (should succeed)
        data['role'] = 'mentor'
        data['username'] = 'newmentor'
        # Need to provide email as it might be required in RegisterSerializer
        data['email'] = 'newmentor@example.com'
        response = self.client.post(url, data)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_register_branch_isolation(self):
        self.client.force_authenticate(user=self.admin)
        url = reverse('user-list')
        
        # Branch 3 which admin doesn't have access to
        branch3 = Branch.objects.create(name="Bukhara")
        
        data = {
            'username': 'mentor3',
            'password': 'password123',
            'email': 'm3@ex.com',
            'role': 'mentor',
            'branch_id': branch3.id
        }
        # Should succeed but auto-assign to admin's primary branch because they lack access to branch3
        response = self.client.post(url, data)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        new_user = User.objects.get(username='mentor3')
        self.assertEqual(new_user.branch.id, self.admin.branch.id)

    def test_user_list_filtering(self):
        # Super admin sees everyone
        self.client.force_authenticate(user=self.super_admin)
        url = reverse('users-list') 
        response = self.client.get(url)
        # UsersListView only returns mentors for non-superadmin, 
        # but for superadmin it returns all users.
        # We have super_admin, admin, mentor = 3 users
        self.assertEqual(len(response.data.get('results', response.data)), 3)
        
        # Admin sees mentors in their branches
        self.client.force_authenticate(user=self.admin)
        response = self.client.get(url)
        # Should see mentor1 (in Tashkent)
        self.assertEqual(len(response.data.get('results', response.data)), 1)
        
        # If we add a mentor in Samarkand, they should see them too (since admin has access to branch2)
        User.objects.create_user(username='sam_mentor', password='pw', role='mentor', branch=self.branch2)
        response = self.client.get(url)
        self.assertEqual(len(response.data.get('results', response.data)), 2) # mentor1 and sam_mentor

    def test_username_uniqueness_and_check_endpoint(self):
        check_url = reverse('user-check-username')
        register_url = reverse('user-list')

        # Mentor cannot probe usernames
        self.client.force_authenticate(user=self.mentor)
        self.assertEqual(self.client.get(check_url, {'username': 'admin1'}).status_code, status.HTTP_403_FORBIDDEN)

        # Admin / SuperAdmin can check username availability (case-insensitive)
        self.client.force_authenticate(user=self.admin)
        taken_res = self.client.get(check_url, {'username': 'ADMIN1'})
        self.assertEqual(taken_res.status_code, status.HTTP_200_OK)
        self.assertTrue(taken_res.data['exists'])
        self.assertFalse(taken_res.data['available'])

        free_res = self.client.get(check_url, {'username': 'brand_new_mentor'})
        self.assertEqual(free_res.status_code, status.HTTP_200_OK)
        self.assertFalse(free_res.data['exists'])
        self.assertTrue(free_res.data['available'])

        # Creating with existing username (even different case) fails with Uzbek message
        dup_res = self.client.post(register_url, {
            'username': 'Mentor1',
            'password': 'password123',
            'role': 'mentor',
            'branch_id': self.branch.id,
        })
        self.assertEqual(dup_res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('username', dup_res.data)
        self.assertIn('mavjud', str(dup_res.data['username'][0]).lower())


class CrossTenantAuthSecurityTests(APITestCase):
    """Multi-tenant JWT xavfsizligini tekshiruvchi testlar."""

    def setUp(self):
        from tenants.models import Tenant, Domain
        self.tenant_a = Tenant.objects.create(name="Markaz A", schema_name="tenant_markaz_a")
        self.domain_a = Domain.objects.create(domain="a.crm.uz", tenant=self.tenant_a, is_primary=True)

        self.tenant_b = Tenant.objects.create(name="Markaz B", schema_name="tenant_markaz_b")
        self.domain_b = Domain.objects.create(domain="b.crm.uz", tenant=self.tenant_b, is_primary=True)

        self.user_a = User.objects.create_user(username="admin_a", password="password123", role="admin")

    def test_login_returns_tenant_info_in_claims(self):
        """Login qilganda JWT tokenida tenant_schema bo'lishi kerak."""
        from authenticatsiya.serializers import LoginSerializer
        from tenants.context import set_current_tenant, clear_current_tenant

        set_current_tenant(self.tenant_a)
        try:
            token = LoginSerializer.get_token(self.user_a)
            self.assertEqual(token.get('tenant_schema'), self.tenant_a.schema_name)
            self.assertEqual(token.get('tenant_id'), self.tenant_a.id)
        finally:
            clear_current_tenant()

    def test_cross_tenant_token_replay_rejected(self):
        """A markaz tokeni bilan B markaz domeniga kirish taqiqlanishi kerak (401)."""
        from authenticatsiya.serializers import LoginSerializer
        from tenants.context import set_current_tenant, clear_current_tenant

        # 1. A markazda login qilib token olamiz
        set_current_tenant(self.tenant_a)
        try:
            refresh = LoginSerializer.get_token(self.user_a)
            access_token = str(refresh.access_token)
        finally:
            clear_current_tenant()

        # 2. Ushbu tokenni B markaz domeniga yuboramiz
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token}')
        response = self.client.get('/api/user/me/', HTTP_HOST='b.crm.uz')

        # 3. 401 Unauthorized qaytishi SHART
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertIn("boshqa o'quv markaziga tegishli", str(response.data))
