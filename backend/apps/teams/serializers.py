import os
import re
from urllib.parse import urlparse
from rest_framework import serializers
from apps.projects.models import TeamMember
from .models import TeamAnnouncement, TeamFile, TeamLink, TeamMessage, TeamTask

ALLOWED_FILE_EXTENSIONS = {
    '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx',
    '.png', '.jpg', '.jpeg', '.txt', '.md', '.zip', '.csv',
}
MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB

# File signature (magic bytes) checks to prevent disguised executables/scripts
MAGIC_SIGNATURES = {
    '.pdf': (b'%PDF-',),
    '.png': (b'\x89PNG\r\n\x1a\n',),
    '.jpg': (b'\xff\xd8\xff',),
    '.jpeg': (b'\xff\xd8\xff',),
    '.zip': (b'PK\x03\x04', b'PK\x05\x06'),
    '.docx': (b'PK\x03\x04',),
    '.xlsx': (b'PK\x03\x04',),
    '.pptx': (b'PK\x03\x04',),
    '.doc': (b'\xd0\xcf\x11\xe0',),
    '.xls': (b'\xd0\xcf\x11\xe0',),
    '.ppt': (b'\xd0\xcf\x11\xe0',),
}


def sanitize_filename(name):
    base = os.path.basename(name or 'upload')
    cleaned = re.sub(r'[^A-Za-z0-9._ -]', '_', base).strip()
    return cleaned[:180] or 'upload'


def _display_name(user):
    if not user:
        return ''
    profile = getattr(user, 'profile', None)
    return profile.full_name if profile and profile.full_name else user.email


class TeamMessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.SerializerMethodField()

    class Meta:
        model = TeamMessage
        fields = ['id', 'project', 'sender', 'sender_name', 'message_text', 'created_at']
        read_only_fields = ['project', 'sender', 'created_at']

    def validate_message_text(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError('Message cannot be empty.')
        if len(cleaned) > 2000:
            raise serializers.ValidationError('Message cannot exceed 2000 characters.')
        return cleaned

    def get_sender_name(self, obj):
        return _display_name(obj.sender)


class TeamTaskSerializer(serializers.ModelSerializer):
    assigned_to_name = serializers.SerializerMethodField()
    created_by_name = serializers.SerializerMethodField()

    class Meta:
        model = TeamTask
        fields = [
            'id', 'project', 'title', 'description',
            'assigned_to', 'assigned_to_name',
            'created_by', 'created_by_name',
            'due_date', 'status', 'created_at', 'updated_at',
        ]
        read_only_fields = ['project', 'created_by', 'created_at', 'updated_at']

    def get_assigned_to_name(self, obj):
        return _display_name(obj.assigned_to)

    def get_created_by_name(self, obj):
        return _display_name(obj.created_by)

    def validate_assigned_to(self, value):
        if value is None:
            return value
        project = self.context.get('project')
        if project:
            is_member = (
                value.id == project.owner_id
                or TeamMember.objects.filter(
                    project=project,
                    student=value,
                    membership_status=TeamMember.MembershipStatus.ACTIVE,
                ).exists()
            )
            if not is_member:
                raise serializers.ValidationError('Tasks can only be assigned to approved team members.')
        return value


class TeamFileSerializer(serializers.ModelSerializer):
    uploaded_by_name = serializers.SerializerMethodField()

    class Meta:
        model = TeamFile
        fields = ['id', 'project', 'uploaded_by', 'uploaded_by_name', 'original_filename', 'file_size', 'uploaded_at']
        read_only_fields = ['project', 'uploaded_by', 'original_filename', 'file_size', 'uploaded_at']

    def get_uploaded_by_name(self, obj):
        return _display_name(obj.uploaded_by)


class TeamFileUploadSerializer(serializers.Serializer):
    file = serializers.FileField()

    def validate_file(self, f):
        safe_name = sanitize_filename(f.name)
        ext = os.path.splitext(safe_name)[1].lower()
        if ext not in ALLOWED_FILE_EXTENSIONS:
            raise serializers.ValidationError(f'File type {ext or "unknown"} is not permitted.')
        if f.size > MAX_FILE_SIZE_BYTES:
            raise serializers.ValidationError('File size exceeds the 10 MB limit.')

        # Inspect file header bytes
        header = f.read(16)
        f.seek(0)
        expected_sigs = MAGIC_SIGNATURES.get(ext)
        if expected_sigs and not any(header.startswith(sig) for sig in expected_sigs):
            raise serializers.ValidationError(
                f'File content does not match the declared {ext} file type.'
            )
        f.name = safe_name
        return f


class TeamLinkSerializer(serializers.ModelSerializer):
    shared_by_name = serializers.SerializerMethodField()

    class Meta:
        model = TeamLink
        fields = ['id', 'project', 'shared_by', 'shared_by_name', 'title', 'url', 'created_at']
        read_only_fields = ['project', 'shared_by', 'created_at']

    def validate_url(self, value):
        parsed = urlparse(value.strip())
        if parsed.scheme not in ('http', 'https') or not parsed.netloc:
            raise serializers.ValidationError('Only valid http:// and https:// URLs are permitted.')
        return value.strip()

    def get_shared_by_name(self, obj):
        return _display_name(obj.shared_by)


class TeamAnnouncementSerializer(serializers.ModelSerializer):
    author_name = serializers.SerializerMethodField()

    class Meta:
        model = TeamAnnouncement
        fields = ['id', 'project', 'author', 'author_name', 'title', 'content', 'created_at']
        read_only_fields = ['project', 'author', 'created_at']

    def get_author_name(self, obj):
        return _display_name(obj.author)
