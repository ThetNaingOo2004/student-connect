from django.db import transaction
from django.db.models import Count, F, Q
from django.utils import timezone
from rest_framework import generics, permissions, serializers, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import Skill
from .models import (
    Project,
    ProjectCategory,
    ProjectRequiredSkill,
    ProjectRole,
    TeamMember,
)
from .serializers import (
    ProjectCategorySerializer,
    ProjectDetailSerializer,
    ProjectListSerializer,
)


class ProjectCreateSerializer(serializers.Serializer):
    title = serializers.CharField(min_length=3, max_length=200)
    category = serializers.PrimaryKeyRelatedField(queryset=ProjectCategory.objects.filter(is_active=True))
    short_description = serializers.CharField(min_length=5, max_length=300)
    description = serializers.CharField(min_length=10, max_length=5000)
    goals = serializers.CharField(required=False, allow_blank=True, max_length=2000, default='')
    capacity = serializers.IntegerField(min_value=2, max_value=20, default=5)
    application_deadline = serializers.DateField(required=False, allow_null=True, default=None)
    project_deadline = serializers.DateField(required=False, allow_null=True, default=None)
    required_skill_ids = serializers.ListField(
        child=serializers.IntegerField(min_value=1),
        required=False,
        max_length=15,
        default=list,
    )
    roles = serializers.JSONField(required=False, default=list)

    def validate_roles(self, value):
        if isinstance(value, str):
            items = [r.strip()[:100] for r in value.split(',') if r.strip()]
        elif isinstance(value, list):
            items = [str(r).strip()[:100] for r in value if str(r).strip()]
        else:
            raise serializers.ValidationError('Roles must be a list or comma-separated string.')
        return items[:10]


class ProjectCategoryListView(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    queryset = ProjectCategory.objects.filter(is_active=True)
    serializer_class = ProjectCategorySerializer
    pagination_class = None


class ProjectListView(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = ProjectListSerializer

    def get_queryset(self):
        qs = (
            Project.objects.exclude(status=Project.Status.DRAFT)
            .select_related('category', 'owner')
            .prefetch_related('required_skills__skill', 'memberships')
            .annotate(
                active_members=Count(
                    'memberships',
                    filter=Q(memberships__membership_status=TeamMember.MembershipStatus.ACTIVE),
                    distinct=True,
                )
            )
        )

        params = self.request.query_params
        q = params.get('q', '').strip()
        if q:
            qs = qs.filter(
                Q(title__icontains=q)
                | Q(short_description__icontains=q)
                | Q(description__icontains=q)
            )

        category = params.get('category')
        if category and category.isdigit():
            qs = qs.filter(category_id=int(category))

        skill = params.get('skill')
        if skill and skill.isdigit():
            qs = qs.filter(required_skills__skill_id=int(skill))

        experience_level = params.get('experience_level')
        if experience_level:
            qs = qs.filter(required_skills__preferred_level=experience_level)

        status_param = params.get('status')
        if status_param:
            qs = qs.filter(status=status_param)

        available_only = params.get('available_only')
        if available_only in ('true', '1', 'yes'):
            qs = qs.filter(active_members__lt=F('capacity')).filter(
                status__in=[Project.Status.OPEN, Project.Status.ALMOST_FULL]
            )

        sort = params.get('sort', 'newest')
        if sort == 'deadline':
            qs = qs.order_by('application_deadline', '-created_at')
        elif sort == 'capacity':
            qs = qs.order_by('-capacity', '-created_at')
        else:
            qs = qs.order_by('-created_at')

        return qs.distinct()


class ProjectDetailView(generics.RetrieveAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = ProjectDetailSerializer
    queryset = (
        Project.objects.exclude(status=Project.Status.DRAFT)
        .select_related('category', 'owner__profile')
        .prefetch_related(
            'required_skills__skill',
            'roles',
            'experience_targets',
            'memberships__student__profile',
        )
    )


class ProjectCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        if not request.user.is_verified:
            raise PermissionDenied('Please verify your KBU email before creating a project team.')

        data = request.data.copy()
        if data.get('application_deadline') == '':
            data['application_deadline'] = None
        if data.get('project_deadline') == '':
            data['project_deadline'] = None

        serializer = ProjectCreateSerializer(data=data)
        serializer.is_valid(raise_exception=True)
        v = serializer.validated_data

        proj = Project.objects.create(
            title=v['title'].strip(),
            category=v['category'],
            short_description=v['short_description'].strip(),
            description=v['description'].strip(),
            goals=v['goals'].strip(),
            owner=request.user,
            capacity=v['capacity'],
            status=Project.Status.OPEN,
            application_deadline=v['application_deadline'],
            project_deadline=v['project_deadline'],
            published_at=timezone.now(),
        )

        TeamMember.objects.get_or_create(
            project=proj,
            student=request.user,
            defaults={'role': 'Team Leader'},
        )

        skills = Skill.objects.filter(id__in=v['required_skill_ids'], is_active=True)
        for skill in skills:
            ProjectRequiredSkill.objects.get_or_create(project=proj, skill=skill)

        for role_name in v['roles']:
            ProjectRole.objects.get_or_create(project=proj, role_name=role_name)

        return Response(ProjectDetailSerializer(proj).data, status=status.HTTP_201_CREATED)
