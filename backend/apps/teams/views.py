from django.db.models import Q
from django.http import FileResponse
from django.shortcuts import get_object_or_404
from rest_framework import permissions, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User
from apps.projects.models import Project, TeamMember
from apps.projects.serializers import ProjectListSerializer, TeamMemberSerializer
from .models import TeamAnnouncement, TeamFile, TeamLink, TeamMessage, TeamTask
from .permissions import is_approved_team_member
from .serializers import (
    TeamAnnouncementSerializer,
    TeamFileSerializer,
    TeamFileUploadSerializer,
    TeamLinkSerializer,
    TeamMessageSerializer,
    TeamTaskSerializer,
    sanitize_filename,
)


def _get_authorized_project(request, project_id):
    project = get_object_or_404(Project, id=project_id)
    if not is_approved_team_member(request.user, project):
        raise PermissionDenied('Only approved team members can access this workspace.')
    return project


def _can_delete_resource(user, project, resource_owner_id):
    return (
        user.role == User.Role.ADMIN
        or project.owner_id == user.id
        or resource_owner_id == user.id
    )


class MyTeamsListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if request.user.role == User.Role.ADMIN:
            qs = Project.objects.exclude(status=Project.Status.DRAFT)
        else:
            qs = Project.objects.filter(
                Q(owner=request.user)
                | Q(
                    memberships__student=request.user,
                    memberships__membership_status=TeamMember.MembershipStatus.ACTIVE,
                )
            ).distinct()
        qs = qs.select_related('category').prefetch_related('required_skills__skill', 'memberships')
        return Response(ProjectListSerializer(qs, many=True).data)


class TeamOverviewView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, project_id):
        project = _get_authorized_project(request, project_id)
        members = project.memberships.filter(
            membership_status=TeamMember.MembershipStatus.ACTIVE
        ).select_related('student__profile')
        tasks = project.team_tasks.all()
        total_tasks = tasks.count()
        completed_tasks = tasks.filter(status=TeamTask.Status.COMPLETED).count()
        progress_pct = int(round((completed_tasks / total_tasks) * 100)) if total_tasks else 0
        announcements = project.team_announcements.select_related('author__profile')[:5]

        return Response({
            'project': ProjectListSerializer(project).data,
            'members': TeamMemberSerializer(members, many=True).data,
            'task_stats': {
                'total': total_tasks,
                'completed': completed_tasks,
                'progress_percentage': progress_pct,
            },
            'announcements': TeamAnnouncementSerializer(announcements, many=True).data,
        })


class TeamMessageListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, project_id):
        project = _get_authorized_project(request, project_id)
        msgs = project.team_messages.select_related('sender__profile')
        return Response(TeamMessageSerializer(msgs, many=True).data)

    def post(self, request, project_id):
        project = _get_authorized_project(request, project_id)
        serializer = TeamMessageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        msg = serializer.save(project=project, sender=request.user)
        return Response(TeamMessageSerializer(msg).data, status=status.HTTP_201_CREATED)


class TeamTaskListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, project_id):
        project = _get_authorized_project(request, project_id)
        tasks = project.team_tasks.select_related('assigned_to__profile', 'created_by__profile')
        return Response(TeamTaskSerializer(tasks, many=True).data)

    def post(self, request, project_id):
        project = _get_authorized_project(request, project_id)
        serializer = TeamTaskSerializer(data=request.data, context={'project': project})
        serializer.is_valid(raise_exception=True)
        task = serializer.save(project=project, created_by=request.user)
        return Response(TeamTaskSerializer(task).data, status=status.HTTP_201_CREATED)


class TeamTaskDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, project_id, task_id):
        project = _get_authorized_project(request, project_id)
        task = get_object_or_404(TeamTask, id=task_id, project=project)
        serializer = TeamTaskSerializer(task, data=request.data, partial=True, context={'project': project})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def delete(self, request, project_id, task_id):
        project = _get_authorized_project(request, project_id)
        task = get_object_or_404(TeamTask, id=task_id, project=project)
        if not _can_delete_resource(request.user, project, task.created_by_id):
            raise PermissionDenied('Only the task creator, team leader, or an admin can delete this task.')
        task.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class TeamFileListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def get(self, request, project_id):
        project = _get_authorized_project(request, project_id)
        files = project.team_files.select_related('uploaded_by__profile')
        return Response(TeamFileSerializer(files, many=True).data)

    def post(self, request, project_id):
        project = _get_authorized_project(request, project_id)
        serializer = TeamFileUploadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        uploaded = serializer.validated_data['file']
        safe_name = sanitize_filename(uploaded.name)
        tf = TeamFile.objects.create(
            project=project,
            uploaded_by=request.user,
            file=uploaded,
            original_filename=safe_name,
            file_size=uploaded.size,
        )
        return Response(TeamFileSerializer(tf).data, status=status.HTTP_201_CREATED)


class TeamFileDownloadView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, project_id, file_id):
        project = _get_authorized_project(request, project_id)
        tf = get_object_or_404(TeamFile, id=file_id, project=project)
        response = FileResponse(
            tf.file.open('rb'),
            as_attachment=True,
            filename=sanitize_filename(tf.original_filename),
        )
        response['X-Content-Type-Options'] = 'nosniff'
        return response

    def delete(self, request, project_id, file_id):
        project = _get_authorized_project(request, project_id)
        tf = get_object_or_404(TeamFile, id=file_id, project=project)
        if not _can_delete_resource(request.user, project, tf.uploaded_by_id):
            raise PermissionDenied('Only the file uploader, team leader, or an admin can delete this file.')
        tf.file.delete(save=False)
        tf.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class TeamLinkListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, project_id):
        project = _get_authorized_project(request, project_id)
        links = project.team_links.select_related('shared_by__profile')
        return Response(TeamLinkSerializer(links, many=True).data)

    def post(self, request, project_id):
        project = _get_authorized_project(request, project_id)
        serializer = TeamLinkSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        link = serializer.save(project=project, shared_by=request.user)
        return Response(TeamLinkSerializer(link).data, status=status.HTTP_201_CREATED)


class TeamLinkDeleteView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, project_id, link_id):
        project = _get_authorized_project(request, project_id)
        link = get_object_or_404(TeamLink, id=link_id, project=project)
        if not _can_delete_resource(request.user, project, link.shared_by_id):
            raise PermissionDenied('Only the person who shared this link, team leader, or an admin can delete it.')
        link.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class TeamAnnouncementListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, project_id):
        project = _get_authorized_project(request, project_id)
        items = project.team_announcements.select_related('author__profile')
        return Response(TeamAnnouncementSerializer(items, many=True).data)

    def post(self, request, project_id):
        project = _get_authorized_project(request, project_id)
        serializer = TeamAnnouncementSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ann = serializer.save(project=project, author=request.user)
        return Response(TeamAnnouncementSerializer(ann).data, status=status.HTTP_201_CREATED)
