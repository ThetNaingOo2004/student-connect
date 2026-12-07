from rest_framework.test import APITestCase
from apps.accounts.models import Follow, User
from apps.projects.models import Project, ProjectCategory, TeamMember


class Stage5TeamWorkspaceTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(email='owner@kbu.local', password='password123', is_verified=True)
        self.member = User.objects.create_user(email='member@kbu.local', password='password123', is_verified=True)
        self.outsider = User.objects.create_user(email='outsider@kbu.local', password='password123', is_verified=True)

        # Outsider follows the member — must still be denied workspace access
        Follow.objects.create(follower=self.outsider, followed_student=self.member)

        cat = ProjectCategory.objects.create(name='Software Development')
        self.project = Project.objects.create(
            title='Private Workspace Project',
            category=cat,
            short_description='Test workspace',
            description='Details',
            owner=self.owner,
            capacity=4,
            status=Project.Status.OPEN,
        )
        TeamMember.objects.create(project=self.project, student=self.member, role='Developer')

    def _auth(self, email):
        res = self.client.post('/api/auth/login/', {'email': email, 'password': 'password123'})
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")

    def test_follower_cannot_access_private_team_workspace(self):
        self._auth('outsider@kbu.local')
        res = self.client.get(f'/api/teams/{self.project.id}/')
        self.assertEqual(res.status_code, 403)
        msg_res = self.client.post(f'/api/teams/{self.project.id}/messages/', {'message_text': 'Hi'})
        self.assertEqual(msg_res.status_code, 403)

    def test_approved_member_can_use_chat_tasks_and_links(self):
        self._auth('member@kbu.local')
        ov = self.client.get(f'/api/teams/{self.project.id}/')
        self.assertEqual(ov.status_code, 200)

        msg = self.client.post(f'/api/teams/{self.project.id}/messages/', {'message_text': 'Hello team!'})
        self.assertEqual(msg.status_code, 201)

        task = self.client.post(f'/api/teams/{self.project.id}/tasks/', {
            'title': 'Build API',
            'assigned_to': self.member.id,
        })
        self.assertEqual(task.status_code, 201)

        # Cannot assign task to non-member
        bad_task = self.client.post(f'/api/teams/{self.project.id}/tasks/', {
            'title': 'Invalid Assignee',
            'assigned_to': self.outsider.id,
        })
        self.assertEqual(bad_task.status_code, 400)

        link = self.client.post(f'/api/teams/{self.project.id}/links/', {
            'title': 'GitHub Repo',
            'url': 'https://github.com/example/repo',
        })
        self.assertEqual(link.status_code, 201)
