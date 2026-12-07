import logging
from django.conf import settings
from django.core.mail import send_mail
from django.core.signing import BadSignature, SignatureExpired, TimestampSigner
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .models import Follow, Interest, RoleOption, Skill, StudentProfile, User
from .serializers import (
    InterestSerializer,
    RegisterSerializer,
    RoleOptionSerializer,
    SkillSerializer,
    StudentProfileSerializer,
    StudentProfileUpdateSerializer,
    UserMeSerializer,
)

logger = logging.getLogger(__name__)
EMAIL_VERIFY_SALT = 'student-connect-email-verify-v1'
EMAIL_VERIFY_MAX_AGE = 60 * 60 * 24  # 24 hours


def _issue_verification_token(user):
    signer = TimestampSigner(salt=EMAIL_VERIFY_SALT)
    return signer.sign(f'{user.pk}:{user.email}')


def _send_verification_email(user, token):
    verify_url = f'{settings.FRONTEND_URL}/#/verify-email?token={token}'
    try:
        send_mail(
            subject='Verify your Student Connect (KBU) account',
            message=(
                f'Welcome to Student Connect!\n\n'
                f'Click the link below to verify your KBU email (valid for 24 hours):\n'
                f'{verify_url}\n\n'
                f'Or paste this verification token into the verification page:\n{token}\n'
            ),
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=True,
        )
    except Exception:
        logger.warning('Failed to dispatch verification email for user_id=%s', user.pk)


class ThrottledTokenObtainPairView(TokenObtainPairView):
    throttle_scope = 'auth_login'


class ThrottledTokenRefreshView(TokenRefreshView):
    throttle_scope = 'auth_login'


class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get('refresh')
        if not refresh_token:
            return Response({'detail': 'Refresh token is required.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            token = RefreshToken(refresh_token)
            token.blacklist()
        except Exception:
            return Response({'detail': 'Invalid or already revoked token.'}, status=status.HTTP_400_BAD_REQUEST)
        return Response({'message': 'Logged out successfully.'}, status=status.HTTP_200_OK)


class RegisterView(generics.CreateAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = RegisterSerializer
    throttle_scope = 'auth_register'

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        payload = {
            'message': (
                'Registration successful. Your account is active.'
                if user.is_verified
                else 'Registration successful. Check your KBU email for your signed verification link.'
            ),
            'user_id': user.id,
            'email': user.email,
            'is_verified': user.is_verified,
        }

        if not user.is_verified:
            token = _issue_verification_token(user)
            _send_verification_email(user, token)
            if settings.DEBUG:
                payload['dev_verification_token'] = token

        logger.info('New account registered user_id=%s verified=%s', user.pk, user.is_verified)
        return Response(payload, status=status.HTTP_201_CREATED)


class VerifyEmailView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth_verify'

    def post(self, request):
        token = (request.data.get('token') or '').strip()
        if not token:
            return Response(
                {'detail': 'A valid signed verification token is required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        signer = TimestampSigner(salt=EMAIL_VERIFY_SALT)
        try:
            unsigned = signer.unsign(token, max_age=EMAIL_VERIFY_MAX_AGE)
            user_id_str, email = unsigned.split(':', 1)
            user = User.objects.get(pk=int(user_id_str), email=email)
        except SignatureExpired:
            return Response(
                {'detail': 'Verification token has expired. Please request a new one.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        except (BadSignature, ValueError, User.DoesNotExist):
            return Response(
                {'detail': 'Invalid verification token.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not user.is_verified:
            user.is_verified = True
            user.save(update_fields=['is_verified'])
            logger.info('Account verified user_id=%s', user.pk)

        return Response({'message': 'Email verified successfully.', 'email': user.email})


class ResendVerificationView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth_verify'

    def post(self, request):
        email = (request.data.get('email') or '').strip().lower()
        # Generic response prevents user enumeration
        generic_msg = 'If an unverified account exists for that email, a new verification link has been sent.'
        if not email:
            return Response({'message': generic_msg})

        user = User.objects.filter(email=email, is_verified=False).first()
        payload = {'message': generic_msg}
        if user:
            token = _issue_verification_token(user)
            _send_verification_email(user, token)
            if settings.DEBUG:
                payload['dev_verification_token'] = token
        return Response(payload)


class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        StudentProfile.objects.get_or_create(user=request.user)
        serializer = UserMeSerializer(request.user, context={'request': request})
        return Response(serializer.data)


class MyProfileView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        profile, _ = StudentProfile.objects.get_or_create(user=request.user)
        serializer = StudentProfileSerializer(profile, context={'request': request})
        return Response(serializer.data)

    def patch(self, request):
        profile, _ = StudentProfile.objects.get_or_create(user=request.user)
        serializer = StudentProfileUpdateSerializer(
            profile, data=request.data, partial=True, context={'request': request}
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(StudentProfileSerializer(profile, context={'request': request}).data)


class PublicProfileView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, user_id):
        profile = get_object_or_404(StudentProfile, user_id=user_id)
        serializer = StudentProfileSerializer(profile, context={'request': request})
        return Response(serializer.data)


class FollowToggleView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, user_id):
        target = get_object_or_404(User, id=user_id)
        if target.id == request.user.id:
            return Response(
                {'detail': 'You cannot follow yourself.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        Follow.objects.get_or_create(follower=request.user, followed_student=target)
        return Response({'status': 'following', 'followed_user_id': target.id}, status=status.HTTP_201_CREATED)

    def delete(self, request, user_id):
        target = get_object_or_404(User, id=user_id)
        Follow.objects.filter(follower=request.user, followed_student=target).delete()
        return Response({'status': 'unfollowed', 'followed_user_id': target.id})


class FollowersListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, user_id):
        target = get_object_or_404(User, id=user_id)
        follower_ids = Follow.objects.filter(followed_student=target).values_list('follower_id', flat=True)
        profiles = StudentProfile.objects.filter(user_id__in=follower_ids)
        return Response(StudentProfileSerializer(profiles, many=True, context={'request': request}).data)


class FollowingListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, user_id):
        target = get_object_or_404(User, id=user_id)
        following_ids = Follow.objects.filter(follower=target).values_list('followed_student_id', flat=True)
        profiles = StudentProfile.objects.filter(user_id__in=following_ids)
        return Response(StudentProfileSerializer(profiles, many=True, context={'request': request}).data)


class SkillListView(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    queryset = Skill.objects.filter(is_active=True)
    serializer_class = SkillSerializer
    pagination_class = None


class InterestListView(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    queryset = Interest.objects.filter(is_active=True)
    serializer_class = InterestSerializer
    pagination_class = None


class RoleOptionListView(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    queryset = RoleOption.objects.filter(is_active=True)
    serializer_class = RoleOptionSerializer
    pagination_class = None
