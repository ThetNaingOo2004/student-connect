from rest_framework import serializers
from apps.accounts.models import StudentSkill
from .models import (
    Project,
    ProjectCategory,
    ProjectExperienceTarget,
    ProjectRequiredSkill,
    ProjectRole,
    TeamMember,
)


class ProjectCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = ProjectCategory
        fields = ['id', 'name', 'description']


class ProjectRequiredSkillSerializer(serializers.ModelSerializer):
    skill_id = serializers.IntegerField(source='skill.id', read_only=True)
    name = serializers.CharField(source='skill.name', read_only=True)

    class Meta:
        model = ProjectRequiredSkill
        fields = ['id', 'skill_id', 'name', 'preferred_level']


class ProjectRoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProjectRole
        fields = ['id', 'role_name', 'description', 'available_positions']


class ProjectExperienceTargetSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProjectExperienceTarget
        fields = ['id', 'experience_level', 'desired_count']


class TeamMemberSerializer(serializers.ModelSerializer):
    user_id = serializers.IntegerField(source='student.id', read_only=True)
    full_name = serializers.SerializerMethodField()
    major = serializers.SerializerMethodField()

    class Meta:
        model = TeamMember
        fields = ['id', 'user_id', 'full_name', 'major', 'role', 'joined_at']

    def get_full_name(self, obj):
        profile = getattr(obj.student, 'profile', None)
        return (profile.full_name if profile and profile.full_name else obj.student.email)

    def get_major(self, obj):
        profile = getattr(obj.student, 'profile', None)
        return profile.major if profile else ''


class ProjectListSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    required_skills = ProjectRequiredSkillSerializer(many=True, read_only=True)
    member_count = serializers.IntegerField(source='active_member_count', read_only=True)
    available_spaces = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = [
            'id',
            'title',
            'slug',
            'cover_image',
            'category',
            'category_name',
            'short_description',
            'required_skills',
            'member_count',
            'capacity',
            'available_spaces',
            'application_deadline',
            'project_deadline',
            'status',
            'created_at',
        ]

    def get_available_spaces(self, obj):
        return max(0, obj.capacity - obj.active_member_count)


class ProjectDetailSerializer(ProjectListSerializer):
    roles = ProjectRoleSerializer(many=True, read_only=True)
    experience_targets = ProjectExperienceTargetSerializer(many=True, read_only=True)
    team_members = serializers.SerializerMethodField()
    current_experience_distribution = serializers.SerializerMethodField()
    owner_name = serializers.SerializerMethodField()

    class Meta(ProjectListSerializer.Meta):
        fields = ProjectListSerializer.Meta.fields + [
            'description',
            'goals',
            'owner_name',
            'roles',
            'experience_targets',
            'team_members',
            'current_experience_distribution',
        ]

    def get_owner_name(self, obj):
        profile = getattr(obj.owner, 'profile', None)
        return (profile.full_name if profile and profile.full_name else obj.owner.email)

    def get_team_members(self, obj):
        active = obj.memberships.filter(
            membership_status=TeamMember.MembershipStatus.ACTIVE
        ).select_related('student__profile')
        return TeamMemberSerializer(active, many=True).data

    def get_current_experience_distribution(self, obj):
        counts = {'Beginner': 0, 'Intermediate': 0, 'Advanced': 0}
        active_members = obj.memberships.filter(
            membership_status=TeamMember.MembershipStatus.ACTIVE
        ).select_related('student__profile')
        req_skill_ids = list(obj.required_skills.values_list('skill_id', flat=True))

        rank = {'Beginner': 1, 'Intermediate': 2, 'Advanced': 3}
        for member in active_members:
            profile = getattr(member.student, 'profile', None)
            if not profile:
                continue
            qs = StudentSkill.objects.filter(student=profile)
            if req_skill_ids:
                matched_qs = qs.filter(skill_id__in=req_skill_ids)
                if matched_qs.exists():
                    qs = matched_qs
            best = max((rank.get(s.experience_level, 1) for s in qs), default=1)
            level = {1: 'Beginner', 2: 'Intermediate', 3: 'Advanced'}[best]
            counts[level] += 1
        return counts
