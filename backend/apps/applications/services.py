from datetime import date
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.accounts.models import User
from apps.notifications.services import create_notification
from apps.projects.models import Project, TeamMember
from .models import ProjectApplication


def can_review_project(user, project):
    return user.role == User.Role.ADMIN or project.owner_id == user.id


def refresh_project_capacity_status(project):
    if project.status in (Project.Status.CLOSED, Project.Status.COMPLETED, Project.Status.DRAFT):
        return
    active_count = project.memberships.filter(
        membership_status=TeamMember.MembershipStatus.ACTIVE
    ).count()
    if active_count >= project.capacity:
        project.status = Project.Status.FULL
    elif project.capacity - active_count == 1:
        project.status = Project.Status.ALMOST_FULL
    else:
        project.status = Project.Status.OPEN
    project.save(update_fields=['status'])


@transaction.atomic
def submit_application(student, project, application_message, preferred_role=''):
    if not student.is_verified:
        raise ValidationError('Only verified KBU students can apply to projects.')

    project = Project.objects.select_for_update().get(pk=project.pk)

    if project.status not in (Project.Status.OPEN, Project.Status.ALMOST_FULL):
        raise ValidationError('This project is not currently accepting applications.')

    if project.application_deadline and project.application_deadline < date.today():
        raise ValidationError('The application deadline for this project has passed.')

    if project.active_member_count >= project.capacity:
        raise ValidationError('This project has already reached maximum team capacity.')

    if TeamMember.objects.filter(
        project=project,
        student=student,
        membership_status=TeamMember.MembershipStatus.ACTIVE,
    ).exists():
        raise ValidationError('You are already an active member of this project.')

    if ProjectApplication.objects.filter(
        project=project,
        student=student,
        status=ProjectApplication.Status.PENDING,
    ).exists():
        raise ValidationError('You already have a pending application for this project.')

    app = ProjectApplication.objects.create(
        project=project,
        student=student,
        application_message=application_message,
        preferred_role=preferred_role,
        status=ProjectApplication.Status.PENDING,
    )

    create_notification(
        recipient=project.owner,
        notification_type='application_submitted',
        title=f'New application for {project.title}',
        message=f'{student.email} applied to join {project.title}.',
        related_type='application',
        related_id=app.id,
    )
    return app


@transaction.atomic
def withdraw_application(application, student):
    if application.student_id != student.id:
        raise PermissionDenied('You can only withdraw your own application.')
    if application.status != ProjectApplication.Status.PENDING:
        raise ValidationError('Only pending applications can be withdrawn.')
    application.status = ProjectApplication.Status.WITHDRAWN
    application.save(update_fields=['status'])
    return application


@transaction.atomic
def accept_application(application, reviewer, comment=''):
    project = Project.objects.select_for_update().get(pk=application.project_id)
    if not can_review_project(reviewer, project):
        raise PermissionDenied('You do not have permission to review applications for this project.')

    if application.status != ProjectApplication.Status.PENDING:
        raise ValidationError('Only pending applications can be accepted.')

    active_count = project.memberships.filter(
        membership_status=TeamMember.MembershipStatus.ACTIVE
    ).count()
    if active_count >= project.capacity:
        raise ValidationError('Cannot accept application: project team is already full.')

    TeamMember.objects.get_or_create(
        project=project,
        student=application.student,
        defaults={
            'role': application.preferred_role or 'Member',
            'membership_status': TeamMember.MembershipStatus.ACTIVE,
        },
    )

    application.status = ProjectApplication.Status.ACCEPTED
    application.reviewer = reviewer
    application.reviewer_comment = comment
    application.reviewed_at = timezone.now()
    application.save(update_fields=['status', 'reviewer', 'reviewer_comment', 'reviewed_at'])

    refresh_project_capacity_status(project)

    create_notification(
        recipient=application.student,
        notification_type='application_accepted',
        title=f'Application accepted: {project.title}',
        message=f'You are now an approved member of {project.title}. Open your Team Workspace to start collaborating.',
        related_type='team',
        related_id=project.id,
    )
    return application


@transaction.atomic
def reject_application(application, reviewer, comment=''):
    project = Project.objects.select_for_update().get(pk=application.project_id)
    if not can_review_project(reviewer, project):
        raise PermissionDenied('You do not have permission to review applications for this project.')

    if application.status != ProjectApplication.Status.PENDING:
        raise ValidationError('Only pending applications can be rejected.')

    application.status = ProjectApplication.Status.REJECTED
    application.reviewer = reviewer
    application.reviewer_comment = comment
    application.reviewed_at = timezone.now()
    application.save(update_fields=['status', 'reviewer', 'reviewer_comment', 'reviewed_at'])

    create_notification(
        recipient=application.student,
        notification_type='application_rejected',
        title=f'Application update: {project.title}',
        message=f'Your application for {project.title} was not accepted at this time.',
        related_type='project',
        related_id=project.id,
    )
    return application
