from rest_framework.test import APITestCase
from apps.accounts.models import User
from apps.projects.models import Project, ProjectCategory, TeamMember


class Stage4ApplicationTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(email='owner@kbu.local', password='password123', is_verified=True)
        self.s1 = User.objects.create_user(email='s1@kbu.local', password='password123', is_verified=True)
        self.s2 = User.objects.create_user(email='s2@kbu.local', password='password123', is_verified=True)
        cat = ProjectCategory.objects.create(name='Software Development')
        self.project = Project.objects.create(
            title='Tiny Team Project',
            category=cat,
            short_description='Capacity 1 test',
            description='Details',
            owner=self.owner,
            capacity=1,
            status=Project.Status.OPEN,
        )

    def _auth(self, email):
        res = self.client.post('/api/auth/login/', {'email': email, 'password': 'password123'})
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")

    def test_duplicate_application_blocked_and_capacity_enforced_on_accept(self):
        self._auth('s1@kbu.local')
        r1 = self.client.post('/api/applications/', {
            'project_id': self.project.id,
            'application_message': 'I would like to join as a backend developer.',
            'preferred_role': 'Backend Developer',
        })
        self.assertEqual(r1.status_code, 201)
        app1_id = r1.data['id']

        # Duplicate pending application must fail
        r_dup = self.client.post('/api/applications/', {
            'project_id': self.project.id,
            'application_message': 'Applying again right away.',
        })
        self.assertEqual(r_dup.status_code, 400)

        # Student 2 applies
        self._auth('s2@kbu.local')
        r2 = self.client.post('/api/applications/', {
            'project_id': self.project.id,
            'application_message': 'I would also like to join this project.',
        })
        self.assertEqual(r2.status_code, 201)
        app2_id = r2.data['id']

        # Owner accepts Student 1 -> project becomes Full
        self._auth('owner@kbu.local')
        acc1 = self.client.post(f'/api/applications/{app1_id}/accept/')
        self.assertEqual(acc1.status_code, 200)
        self.assertTrue(TeamMember.objects.filter(project=self.project, student=self.s1).exists())
        self.project.refresh_from_db()
        self.assertEqual(self.project.status, Project.Status.FULL)

        # Owner cannot accept Student 2 because capacity=1 is reached
        acc2 = self.client.post(f'/api/applications/{app2_id}/accept/')
        self.assertEqual(acc2.status_code, 400)
