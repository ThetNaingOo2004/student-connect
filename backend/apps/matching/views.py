from django.shortcuts import get_object_or_404
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.projects.models import Project
from apps.projects.serializers import ProjectListSerializer
from .services import calculate_project_match


class RecommendedProjectsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        projects = (
            Project.objects.filter(status__in=[Project.Status.OPEN, Project.Status.ALMOST_FULL])
            .select_related('category', 'owner')
            .prefetch_related('required_skills__skill', 'roles', 'experience_targets', 'memberships')
        )
        results = []
        for proj in projects:
            match = calculate_project_match(request.user, proj)
            proj_data = ProjectListSerializer(proj, context={'request': request}).data
            proj_data['match'] = match
            results.append(proj_data)

        results.sort(key=lambda item: item['match']['match_percentage'], reverse=True)
        return Response(results)


class ProjectMatchDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, project_id):
        project = get_object_or_404(
            Project.objects.exclude(status=Project.Status.DRAFT)
            .select_related('category')
            .prefetch_related('required_skills__skill', 'roles', 'experience_targets', 'memberships'),
            id=project_id,
        )
        return Response(calculate_project_match(request.user, project))
