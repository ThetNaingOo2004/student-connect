from apps.accounts.models import User
from apps.projects.models import TeamMember


def is_approved_team_member(user, project):
    """
    Only approved active team members, the project owner, or Admins may access
    private team workspace resources. Followers and pending/rejected applicants
    are strictly excluded.
    """
    if not user or not user.is_authenticated:
        return False
    if user.role == User.Role.ADMIN or project.owner_id == user.id:
        return True
    return TeamMember.objects.filter(
        project=project,
        student=user,
        membership_status=TeamMember.MembershipStatus.ACTIVE,
    ).exists()
