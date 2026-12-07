from django.test import override_settings
from rest_framework.test import APITestCase
from .models import Skill, User


class Stage2AccountTests(APITestCase):
    def setUp(self):
        self.python_skill = Skill.objects.create(name='Python')
        self.react_skill = Skill.objects.create(name='React')

    @override_settings(ALLOWED_KBU_DOMAINS=['kbu.example.edu'])
    def test_kbu_domain_restriction_blocks_non_kbu_email(self):
        res = self.client.post('/api/auth/register/', {
            'email': 'student@gmail.com',
            'password': 'password123',
            'full_name': 'Test Student',
        })
        self.assertEqual(res.status_code, 400)

    @override_settings(ALLOWED_KBU_DOMAINS=['kbu.example.edu'])
    def test_register_login_and_update_profile_with_skills(self):
        reg = self.client.post('/api/auth/register/', {
            'email': 'alice@kbu.example.edu',
            'password': 'password123',
            'full_name': 'Alice KBU',
        })
        self.assertEqual(reg.status_code, 201)

        login = self.client.post('/api/auth/login/', {
            'email': 'alice@kbu.example.edu',
            'password': 'password123',
        })
        self.assertEqual(login.status_code, 200)
        token = login.data['access']
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

        patch = self.client.patch('/api/students/me/', {
            'faculty': 'Science & Technology',
            'major': 'Digital Technology & Innovation',
            'skills': [
                {'skill_id': self.python_skill.id, 'experience_level': 'Intermediate'},
                {'skill_id': self.react_skill.id, 'experience_level': 'Advanced'},
            ],
        }, format='json')
        self.assertEqual(patch.status_code, 200)
        self.assertEqual(len(patch.data['skills']), 2)

    def test_cannot_follow_self(self):
        user = User.objects.create_user(email='bob@example.com', password='password123')
        login = self.client.post('/api/auth/login/', {'email': 'bob@example.com', 'password': 'password123'})
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['access']}")
        res = self.client.post(f'/api/students/{user.id}/follow/')
        self.assertEqual(res.status_code, 400)
