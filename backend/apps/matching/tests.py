from rest_framework.test import APITestCase
from apps.accounts.models import Interest, Skill, StudentProfile, StudentSkill, User
from apps.projects.models import Project, ProjectCategory, ProjectRequiredSkill


class Stage4MatchingTests(APITestCase):
    def setUp(self):
        self.student = User.objects.create_user(email='s1@kbu.local', password='password123', is_verified=True)
        self.profile = StudentProfile.objects.create(user=self.student, full_name='Student One')
        self.skill_py = Skill.objects.create(name='Python')
        StudentSkill.objects.create(student=self.profile, skill=self.skill_py, experience_level='Intermediate')
        interest = Interest.objects.create(name='Smart Campus')
        self.profile.interests.add(interest)

        cat = ProjectCategory.objects.create(name='Software Development')
        self.project = Project.objects.create(
            title='Smart Campus App',
            category=cat,
            short_description='Campus app built in Python',
            description='Full details',
            owner=self.student,
            capacity=5,
            status=Project.Status.OPEN,
        )
        ProjectRequiredSkill.objects.create(
            project=self.project, skill=self.skill_py, preferred_level='Intermediate'
        )

        login = self.client.post('/api/auth/login/', {'email': 's1@kbu.local', 'password': 'password123'})
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['access']}")

    def test_matching_returns_scores_and_reasons(self):
        res = self.client.get(f'/api/matching/projects/{self.project.id}/')
        self.assertEqual(res.status_code, 200)
        self.assertGreaterEqual(res.data['match_percentage'], 70)
        self.assertEqual(res.data['skill_score'], 100)
        self.assertTrue(len(res.data['reasons']) >= 1)
