import os
from django.conf import settings
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from PIL import Image
from rest_framework import serializers
from .models import (
    Follow,
    Interest,
    RoleOption,
    Skill,
    StudentProfile,
    StudentSkill,
    User,
)

ALLOWED_AVATAR_EXTENSIONS = {'.png', '.jpg', '.jpeg', '.webp'}
MAX_AVATAR_BYTES = 5 * 1024 * 1024  # 5 MB


class SkillSerializer(serializers.ModelSerializer):
    class Meta:
        model = Skill
        fields = ['id', 'name', 'description']


class InterestSerializer(serializers.ModelSerializer):
    class Meta:
        model = Interest
        fields = ['id', 'name']


class RoleOptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = RoleOption
        fields = ['id', 'name']


class StudentSkillSerializer(serializers.ModelSerializer):
    skill_id = serializers.PrimaryKeyRelatedField(
        source='skill',
        queryset=Skill.objects.filter(is_active=True),
    )
    skill_name = serializers.CharField(source='skill.name', read_only=True)

    class Meta:
        model = StudentSkill
        fields = ['id', 'skill_id', 'skill_name', 'experience_level']


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8, max_length=128)
    full_name = serializers.CharField(write_only=True, max_length=150)

    class Meta:
        model = User
        fields = ['email', 'password', 'full_name']

    def validate_email(self, value):
        email = value.strip().lower()
        allowed_domains = getattr(settings, 'ALLOWED_KBU_DOMAINS', [])
        if allowed_domains:
            domain = email.split('@')[-1]
            if domain not in allowed_domains:
                raise serializers.ValidationError(
                    'Please register using an eligible Kasem Bundit University (KBU) email address.'
                )
        if User.objects.filter(email=email).exists():
            raise serializers.ValidationError('An account with this email already exists.')
        return email

    def validate_password(self, value):
        validate_password(value)
        return value

    def validate_full_name(self, value):
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError('Full name must be at least 2 characters.')
        return cleaned

    @transaction.atomic
    def create(self, validated_data):
        full_name = validated_data.pop('full_name')
        auto_verify = getattr(settings, 'AUTO_VERIFY_ON_REGISTER', False)
        user = User.objects.create_user(
            email=validated_data['email'],
            password=validated_data['password'],
            role=User.Role.STUDENT,
            is_verified=auto_verify,
        )
        StudentProfile.objects.create(user=user, full_name=full_name)
        return user


class StudentProfileSerializer(serializers.ModelSerializer):
    user_id = serializers.IntegerField(source='user.id', read_only=True)
    email = serializers.EmailField(source='user.email', read_only=True)
    role = serializers.CharField(source='user.role', read_only=True)
    skills = StudentSkillSerializer(source='student_skills', many=True, read_only=True)
    interests = InterestSerializer(many=True, read_only=True)
    preferred_roles = RoleOptionSerializer(many=True, read_only=True)
    followers_count = serializers.SerializerMethodField()
    following_count = serializers.SerializerMethodField()
    is_following = serializers.SerializerMethodField()

    class Meta:
        model = StudentProfile
        fields = [
            'user_id',
            'email',
            'role',
            'full_name',
            'faculty',
            'major',
            'profile_photo',
            'introduction',
            'skills',
            'interests',
            'preferred_roles',
            'followers_count',
            'following_count',
            'is_following',
            'updated_at',
        ]

    def get_followers_count(self, obj):
        return obj.user.follower_relations.count()

    def get_following_count(self, obj):
        return obj.user.following_relations.count()

    def get_is_following(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated or request.user.id == obj.user_id:
            return False
        return Follow.objects.filter(
            follower=request.user,
            followed_student=obj.user,
        ).exists()


class StudentProfileUpdateSerializer(serializers.ModelSerializer):
    skills = StudentSkillSerializer(many=True, required=False)
    interest_ids = serializers.PrimaryKeyRelatedField(
        source='interests',
        queryset=Interest.objects.filter(is_active=True),
        many=True,
        required=False,
    )
    preferred_role_ids = serializers.PrimaryKeyRelatedField(
        source='preferred_roles',
        queryset=RoleOption.objects.filter(is_active=True),
        many=True,
        required=False,
    )

    class Meta:
        model = StudentProfile
        fields = [
            'full_name',
            'faculty',
            'major',
            'profile_photo',
            'introduction',
            'skills',
            'interest_ids',
            'preferred_role_ids',
        ]

    def validate_profile_photo(self, value):
        if value is None:
            return value
        ext = os.path.splitext(value.name)[1].lower()
        if ext not in ALLOWED_AVATAR_EXTENSIONS:
            raise serializers.ValidationError('Only PNG, JPG, JPEG, and WEBP profile photos are allowed.')
        if value.size > MAX_AVATAR_BYTES:
            raise serializers.ValidationError('Profile photo must be 5 MB or smaller.')
        try:
            img = Image.open(value)
            img.verify()
            value.seek(0)
        except Exception:
            raise serializers.ValidationError('Uploaded file is not a valid image.')
        return value

    def validate_skills(self, value):
        seen = set()
        for item in value:
            skill_id = item['skill'].id
            if skill_id in seen:
                raise serializers.ValidationError('Duplicate skills are not allowed.')
            seen.add(skill_id)
        return value

    @transaction.atomic
    def update(self, instance, validated_data):
        skills_data = validated_data.pop('skills', None)
        interests_data = validated_data.pop('interests', None)
        roles_data = validated_data.pop('preferred_roles', None)

        for attr, val in validated_data.items():
            setattr(instance, attr, val)
        instance.save()

        if interests_data is not None:
            instance.interests.set(interests_data)
        if roles_data is not None:
            instance.preferred_roles.set(roles_data)
        if skills_data is not None:
            instance.student_skills.all().delete()
            StudentSkill.objects.bulk_create([
                StudentSkill(
                    student=instance,
                    skill=item['skill'],
                    experience_level=item['experience_level'],
                )
                for item in skills_data
            ])
        return instance


class UserMeSerializer(serializers.ModelSerializer):
    profile = StudentProfileSerializer(read_only=True)

    class Meta:
        model = User
        fields = ['id', 'email', 'role', 'is_verified', 'profile']
