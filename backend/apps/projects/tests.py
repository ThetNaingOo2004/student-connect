from rest_framework.test import APITestCase
from apps.accounts.models import Skill, User
from .models import Project, ProjectCategory, ProjectRequiredSkill


class Stage3ProjectTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(email='owner@kbu.local', password='password123', is_verified=True)
        self.cat_sw = ProjectCategory.objects.create(name='Software Development')
        self.cat_ai = ProjectCategory.objects.create(name='AI & Data Science')
        self.skill_py = Skill.objects.create(name='Python')

        self.open_proj = Project.objects.create(
            title='Campus Map',
            category=self.cat_sw,
            short_description='Map for KBU',
            description='Detailed map description',
            owner=self.owner,
            capacity=5,
            status=Project.Status.OPEN,
        )
        ProjectRequiredSkill.objects.create(
            project=self.open_proj, skill=self.skill_py, preferred_level='Intermediate'
        )
        self.draft_proj = Project.objects.create(
            title='Secret Draft',
            category=self.cat_ai,
            short_description='Not published',
            description='Draft only',
            owner=self.owner,
            capacity=4,
            status=Project.Status.DRAFT,
        )

    def test_project_list_excludes_draft_and_filters_by_keyword(self):
        res = self.client.get('/api/projects/')
        self.assertEqual(res.status_code, 200)
        titles = [p['title'] for p in res.data['results']]
        self.assertIn('Campus Map', titles)
        self.assertNotIn('Secret Draft', titles)

        filtered = self.client.get('/api/projects/?q=Map')
        self.assertEqual(len(filtered.data['results']), 1)

    def test_project_detail_returns_required_skills_and_composition(self):
        res = self.client.get(f'/api/projects/{self.open_proj.id}/')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data['title'], 'Campus Map')
        self.assertEqual(len(res.data['required_skills']), 1)
        self.assertIn('current_experience_distribution', res.data)
