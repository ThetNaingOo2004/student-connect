from django.conf import settings
from django.db import models
from django.utils.text import slugify
from apps.accounts.models import Skill, StudentSkill


class ProjectCategory(models.Model):
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name


class Project(models.Model):
    class Status(models.TextChoices):
        DRAFT = 'Draft', 'Draft'
        OPEN = 'Open', 'Open'
        ALMOST_FULL = 'Almost Full', 'Almost Full'
        FULL = 'Full', 'Full'
        CLOSED = 'Closed', 'Closed'
        COMPLETED = 'Completed', 'Completed'

    title = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True, blank=True)
    cover_image = models.ImageField(upload_to='projects/', null=True, blank=True)
    category = models.ForeignKey(ProjectCategory, on_delete=models.PROTECT, related_name='projects')
    short_description = models.CharField(max_length=300)
    description = models.TextField()
    goals = models.TextField(blank=True)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='owned_projects',
    )
    capacity = models.PositiveIntegerField(default=5)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT)
    application_deadline = models.DateField(null=True, blank=True)
    project_deadline = models.DateField(null=True, blank=True)
    published_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        if not self.slug:
            base_slug = slugify(self.title)[:200] or 'project'
            slug = base_slug
            counter = 1
            while Project.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f"{base_slug}-{counter}"
                counter += 1
            self.slug = slug
        super().save(*args, **kwargs)

    @property
    def active_member_count(self):
        return self.memberships.filter(membership_status=TeamMember.MembershipStatus.ACTIVE).count()

    def __str__(self):
        return self.title


class ProjectRequiredSkill(models.Model):
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='required_skills')
    skill = models.ForeignKey(Skill, on_delete=models.PROTECT)
    preferred_level = models.CharField(
        max_length=20,
        choices=StudentSkill.ExperienceLevel.choices,
        default=StudentSkill.ExperienceLevel.INTERMEDIATE,
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['project', 'skill'], name='unique_project_required_skill')
        ]

    def __str__(self):
        return f"{self.project.title} - {self.skill.name} ({self.preferred_level})"


class ProjectRole(models.Model):
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='roles')
    role_name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    available_positions = models.PositiveIntegerField(default=1)

    def __str__(self):
        return f"{self.project.title} - {self.role_name}"


class ProjectExperienceTarget(models.Model):
    """Flexible, optional experience-level target per project (no fixed ratio)."""
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='experience_targets')
    experience_level = models.CharField(max_length=20, choices=StudentSkill.ExperienceLevel.choices)
    desired_count = models.PositiveIntegerField(default=1)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['project', 'experience_level'],
                name='unique_project_experience_target',
            )
        ]

    def __str__(self):
        return f"{self.project.title} - {self.experience_level}: {self.desired_count}"


class TeamMember(models.Model):
    class MembershipStatus(models.TextChoices):
        ACTIVE = 'Active', 'Active'
        REMOVED = 'Removed', 'Removed'

    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='memberships')
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='project_memberships',
    )
    role = models.CharField(max_length=100, blank=True)
    membership_status = models.CharField(
        max_length=20,
        choices=MembershipStatus.choices,
        default=MembershipStatus.ACTIVE,
    )
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['project', 'student'],
                name='unique_project_team_member',
            )
        ]

    def __str__(self):
        return f"{self.student.email} in {self.project.title}"
