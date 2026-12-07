from datetime import date, timedelta
from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.utils import timezone
from apps.accounts.models import Skill, StudentProfile, StudentSkill, User
from apps.projects.models import (
    Project,
    ProjectCategory,
    ProjectExperienceTarget,
    ProjectRequiredSkill,
    ProjectRole,
    TeamMember,
)


class Command(BaseCommand):
    help = 'Seed Stage 2 taxonomy + realistic Stage 3 KBU sample projects.'

    def handle(self, *args, **options):
        call_command('seed_stage2')

        owner, _ = User.objects.get_or_create(
            email='admin@kbu.local',
            defaults={'role': User.Role.ADMIN, 'is_staff': True, 'is_verified': True},
        )
        owner.set_password('admin12345')
        owner.save()
        StudentProfile.objects.get_or_create(
            user=owner,
            defaults={'full_name': 'KBU Project Coordinator', 'faculty': 'Science & Technology'},
        )

        member1, _ = User.objects.get_or_create(
            email='somchai@kbu.local',
            defaults={'role': User.Role.STUDENT, 'is_verified': True},
        )
        member1.set_password('student12345')
        member1.save()
        prof1, _ = StudentProfile.objects.get_or_create(
            user=member1,
            defaults={
                'full_name': 'Somchai Prasert',
                'faculty': 'Science & Technology',
                'major': 'Digital Technology & Innovation',
            },
        )

        skills_map = {s.name: s for s in Skill.objects.all()}
        cats_map = {c.name: c for c in ProjectCategory.objects.all()}

        if 'Python' in skills_map:
            StudentSkill.objects.get_or_create(
                student=prof1, skill=skills_map['Python'], defaults={'experience_level': 'Intermediate'}
            )

        sample_projects = [
            {
                'title': 'Smart Campus Navigator (Romklao)',
                'category': cats_map['Software Development'],
                'short_description': 'Interactive web & mobile-friendly campus map with building search and room finder.',
                'description': 'Build a responsive campus navigation tool for KBU Romklao students and visitors, featuring building directories, shuttle schedules, and accessible routes.',
                'goals': 'Launch an MVP for freshman orientation with searchable rooms and live shuttle times.',
                'capacity': 5,
                'status': Project.Status.OPEN,
                'application_deadline': date.today() + timedelta(days=21),
                'project_deadline': date.today() + timedelta(days=90),
                'skills': [('React', 'Intermediate'), ('Python', 'Intermediate'), ('UI/UX Design', 'Beginner')],
                'roles': [('Frontend Developer', 2), ('Backend Developer', 1), ('UI/UX Designer', 1)],
                'targets': [('Beginner', 1), ('Intermediate', 3), ('Advanced', 1)],
                'add_member': True,
            },
            {
                'title': 'AI Lecture Note Summarizer',
                'category': cats_map['AI & Data Science'],
                'short_description': 'Upload lecture slides and generate structured study outlines and key concept glossaries.',
                'description': 'An AI-assisted study tool that helps students digest dense PDFs and slides into concise, structured notes.',
                'goals': 'Support PDF slide uploads, key-term extraction, and bilingual English/Thai summaries.',
                'capacity': 4,
                'status': Project.Status.ALMOST_FULL,
                'application_deadline': date.today() + timedelta(days=10),
                'project_deadline': date.today() + timedelta(days=75),
                'skills': [('Python', 'Advanced'), ('Data Analysis', 'Intermediate')],
                'roles': [('ML Engineer', 1), ('Backend Developer', 1)],
                'targets': [('Intermediate', 2), ('Advanced', 2)],
                'add_member': True,
            },
            {
                'title': 'Green KBU Waste Tracker',
                'category': cats_map['Campus Innovation'],
                'short_description': 'Dashboard and QR check-in system to encourage campus recycling.',
                'description': 'Track recycling bin usage across faculties and display friendly sustainability leaderboards.',
                'goals': 'Deploy QR stations in 3 campus buildings and visualize weekly recycling metrics.',
                'capacity': 4,
                'status': Project.Status.OPEN,
                'application_deadline': date.today() + timedelta(days=30),
                'project_deadline': date.today() + timedelta(days=110),
                'skills': [('JavaScript', 'Beginner'), ('SQL', 'Intermediate'), ('UI/UX Design', 'Intermediate')],
                'roles': [('Web Developer', 2), ('Designer', 1), ('Researcher', 1)],
                'targets': [],  # Demonstrates flexible / unspecified targets
                'add_member': False,
            },
            {
                'title': 'KBU Esports Tournament Hub',
                'category': cats_map['Design & Media'],
                'short_description': 'Bracket manager and team registration portal for university esports events.',
                'description': 'Manage tournament brackets, match schedules, and live score updates for campus gaming clubs.',
                'goals': 'Run a smooth 16-team campus tournament with automated bracket updates.',
                'capacity': 3,
                'status': Project.Status.FULL,
                'application_deadline': date.today() - timedelta(days=2),
                'project_deadline': date.today() + timedelta(days=45),
                'skills': [('React', 'Intermediate'), ('Django', 'Intermediate')],
                'roles': [('Full-Stack Developer', 2)],
                'targets': [('Intermediate', 3)],
                'add_member': True,
            },
        ]

        for item in sample_projects:
            proj, created = Project.objects.get_or_create(
                title=item['title'],
                defaults={
                    'category': item['category'],
                    'short_description': item['short_description'],
                    'description': item['description'],
                    'goals': item['goals'],
                    'owner': owner,
                    'capacity': item['capacity'],
                    'status': item['status'],
                    'application_deadline': item['application_deadline'],
                    'project_deadline': item['project_deadline'],
                    'published_at': timezone.now(),
                },
            )
            if created:
                for skill_name, lvl in item['skills']:
                    if skill_name in skills_map:
                        ProjectRequiredSkill.objects.get_or_create(
                            project=proj, skill=skills_map[skill_name], defaults={'preferred_level': lvl}
                        )
                for role_name, pos in item['roles']:
                    ProjectRole.objects.get_or_create(
                        project=proj, role_name=role_name, defaults={'available_positions': pos}
                    )
                for lvl, count in item['targets']:
                    ProjectExperienceTarget.objects.get_or_create(
                        project=proj, experience_level=lvl, defaults={'desired_count': count}
                    )
                if item['add_member']:
                    TeamMember.objects.get_or_create(
                        project=proj, student=member1, defaults={'role': 'Developer'}
                    )

        self.stdout.write(self.style.SUCCESS('Stage 3 sample projects seeded successfully.'))
