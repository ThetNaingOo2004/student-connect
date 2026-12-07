from django.core.management.base import BaseCommand
from apps.accounts.models import Interest, RoleOption, Skill
from apps.projects.models import ProjectCategory


class Command(BaseCommand):
    help = 'Seed admin-managed skills, interests, preferred roles, and project categories.'

    def handle(self, *args, **options):
        skills = [
            'Python', 'JavaScript', 'React', 'Django', 'SQL',
            'UI/UX Design', 'Java', 'Data Analysis', 'Docker', 'Project Management',
        ]
        interests = [
            'AI & Machine Learning', 'Web Development', 'Mobile Apps',
            'Smart Campus', 'Cybersecurity', 'Digital Innovation', 'Sustainability',
        ]
        roles = [
            'Developer', 'Frontend Developer', 'Backend Developer',
            'UI/UX Designer', 'Researcher', 'Data Analyst', 'Team Lead',
        ]
        categories = [
            'Software Development', 'AI & Data Science', 'Campus Innovation',
            'Business & Entrepreneurship', 'Design & Media',
        ]

        for name in skills:
            Skill.objects.get_or_create(name=name)
        for name in interests:
            Interest.objects.get_or_create(name=name)
        for name in roles:
            RoleOption.objects.get_or_create(name=name)
        for name in categories:
            ProjectCategory.objects.get_or_create(name=name)

        self.stdout.write(self.style.SUCCESS('Stage 2 taxonomy seeded successfully.'))
