from rest_framework.test import APITestCase
from apps.accounts.models import User
from .services import create_notification


class Stage6NotificationTests(APITestCase):
    def setUp(self):
        self.u1 = User.objects.create_user(email='u1@kbu.local', password='password123', is_verified=True)
        self.u2 = User.objects.create_user(email='u2@kbu.local', password='password123', is_verified=True)
        self.n1 = create_notification(self.u1, 'application_accepted', 'Accepted!', 'Welcome to the team.')
        self.n2 = create_notification(self.u2, 'task_assigned', 'New Task', 'Build UI.')

    def _auth(self, email):
        res = self.client.post('/api/auth/login/', {'email': email, 'password': 'password123'})
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")

    def test_user_only_sees_and_marks_own_notifications(self):
        self._auth('u1@kbu.local')
        res = self.client.get('/api/notifications/')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.data), 1)
        self.assertEqual(res.data[0]['id'], self.n1.id)

        # Cannot mark another user's notification
        other = self.client.patch(f'/api/notifications/{self.n2.id}/read/')
        self.assertEqual(other.status_code, 404)

        # Mark own as read
        own = self.client.patch(f'/api/notifications/{self.n1.id}/read/')
        self.assertEqual(own.status_code, 200)
        self.assertTrue(own.data['is_read'])
