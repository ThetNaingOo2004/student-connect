from rest_framework import serializers
from apps.projects.models import Project
from .models import ProjectApplication


class ProjectApplicationSerializer(serializers.ModelSerializer):
    project_title = serializers.CharField(source='project.title', read_only=True)
    student_email = serializers.EmailField(source='student.email', read_only=True)
    student_name = serializers.SerializerMethodField()

    class Meta:
        model = ProjectApplication
        fields = [
            'id',
            'project',
            'project_title',
            'student',
            'student_email',
            'student_name',
            'application_message',
            'preferred_role',
            'status',
            'submitted_at',
            'reviewed_at',
            'reviewer_comment',
        ]
        read_only_fields = ['student', 'status', 'submitted_at', 'reviewed_at', 'reviewer_comment']

    def get_student_name(self, obj):
        profile = getattr(obj.student, 'profile', None)
        return profile.full_name if profile and profile.full_name else obj.student.email


class ApplicationCreateSerializer(serializers.Serializer):
    project_id = serializers.PrimaryKeyRelatedField(
        queryset=Project.objects.all(), source='project'
    )
    application_message = serializers.CharField(min_length=10, max_length=1500)
    preferred_role = serializers.CharField(max_length=100, required=False, allow_blank=True, default='')
