from rest_framework.test import APITestCase
from apps.accounts.models import User


class Stage6AdminTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser(email='admin@kbu.local', password='password123')
        self.student = User.objects.create_user(email='stu@kbu.local', password='password123', is_verified=True)

    def _auth(self, email):
        res = self.client.post('/api/auth/login/', {'email': email, 'password': 'password123'})
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")

    def test_student_cannot_access_admin_endpoints(self):
        self._auth('stu@kbu.local')
        res = self.client.get('/api/admin/overview/')
        self.assertEqual(res.status_code, 403)

    def test_admin_can_view_overview_and_create_skill(self):
        self._auth('admin@kbu.local')
        ov = self.client.get('/api/admin/overview/')
        self.assertEqual(ov.status_code, 200)
        self.assertIn('total_students', ov.data)

        sk = self.client.post('/api/admin/skills/', {'name': 'TypeScript'})
        self.assertEqual(sk.status_code, 201)
