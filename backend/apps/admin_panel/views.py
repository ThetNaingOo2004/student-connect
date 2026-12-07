from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import Skill, User
from apps.accounts.serializers import SkillSerializer
from apps.applications.models import ProjectApplication
from apps.projects.models import Project, ProjectCategory, ProjectRequiredSkill, TeamMember
from apps.projects.serializers import ProjectCategorySerializer, ProjectListSerializer
from .permissions import IsAdminRole


class AdminOverviewView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        return Response({
            'total_students': User.objects.filter(role=User.Role.STUDENT).count(),
            'verified_students': User.objects.filter(role=User.Role.STUDENT, is_verified=True).count(),
            'total_projects': Project.objects.count(),
            'open_projects': Project.objects.filter(status__in=[Project.Status.OPEN, Project.Status.ALMOST_FULL]).count(),
            'pending_applications': ProjectApplication.objects.filter(status=ProjectApplication.Status.PENDING).count(),
            'active_memberships': TeamMember.objects.filter(membership_status=TeamMember.MembershipStatus.ACTIVE).count(),
        })


class AdminStudentListView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        students = User.objects.filter(role=User.Role.STUDENT).select_related('profile').order_by('-created_at')
        data = [
            {
                'id': u.id,
                'email': u.email,
                'full_name': getattr(getattr(u, 'profile', None), 'full_name', ''),
                'faculty': getattr(getattr(u, 'profile', None), 'faculty', ''),
                'is_active': u.is_active,
                'is_verified': u.is_verified,
                'created_at': u.created_at,
            }
            for u in students
        ]
        return Response(data)


class AdminStudentUpdateView(APIView):
    permission_classes = [IsAdminRole]

    def patch(self, request, user_id):
        student = get_object_or_404(User, id=user_id, role=User.Role.STUDENT)
        if 'is_active' in request.data:
            student.is_active = bool(request.data['is_active'])
        if 'is_verified' in request.data:
            student.is_verified = bool(request.data['is_verified'])
        student.save(update_fields=['is_active', 'is_verified'])
        return Response({
            'id': student.id,
            'email': student.email,
            'is_active': student.is_active,
            'is_verified': student.is_verified,
        })


class AdminSkillListCreateView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        return Response(SkillSerializer(Skill.objects.all(), many=True).data)

    def post(self, request):
        serializer = SkillSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        skill = serializer.save()
        return Response(SkillSerializer(skill).data, status=status.HTTP_201_CREATED)


class AdminSkillDeleteView(APIView):
    permission_classes = [IsAdminRole]

    def delete(self, request, skill_id):
        skill = get_object_or_404(Skill, id=skill_id)
        skill.is_active = False
        skill.save(update_fields=['is_active'])
        return Response(status=status.HTTP_204_NO_CONTENT)


class AdminCategoryListCreateView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        return Response(ProjectCategorySerializer(ProjectCategory.objects.all(), many=True).data)

    def post(self, request):
        serializer = ProjectCategorySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        cat = serializer.save()
        return Response(ProjectCategorySerializer(cat).data, status=status.HTTP_201_CREATED)


class AdminProjectListCreateView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        qs = Project.objects.all().select_related('category').prefetch_related('required_skills__skill', 'memberships')
        return Response(ProjectListSerializer(qs, many=True).data)

    def post(self, request):
        data = request.data
        category = get_object_or_404(ProjectCategory, id=data.get('category'))
        proj = Project.objects.create(
            title=data['title'],
            category=category,
            short_description=data.get('short_description', ''),
            description=data.get('description', ''),
            goals=data.get('goals', ''),
            owner=request.user,
            capacity=int(data.get('capacity', 5)),
            status=data.get('status', Project.Status.OPEN),
            application_deadline=data.get('application_deadline') or None,
            project_deadline=data.get('project_deadline') or None,
            published_at=timezone.now() if data.get('status') != Project.Status.DRAFT else None,
        )
        for skill_id in data.get('required_skill_ids', []):
            skill = Skill.objects.filter(id=skill_id).first()
            if skill:
                ProjectRequiredSkill.objects.get_or_create(project=proj, skill=skill)
        return Response(ProjectListSerializer(proj).data, status=status.HTTP_201_CREATED)


class AdminProjectUpdateView(APIView):
    permission_classes = [IsAdminRole]

    def patch(self, request, project_id):
        proj = get_object_or_404(Project, id=project_id)
        for field in ('title', 'short_description', 'description', 'capacity', 'status'):
            if field in request.data:
                setattr(proj, field, request.data[field])
        proj.save()
        return Response(ProjectListSerializer(proj).data)
