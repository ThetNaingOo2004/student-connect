from django.shortcuts import get_object_or_404
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User
from .models import ProjectApplication
from .serializers import ApplicationCreateSerializer, ProjectApplicationSerializer
from .services import (
    accept_application,
    reject_application,
    submit_application,
    withdraw_application,
)


class SubmitApplicationView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ApplicationCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        app = submit_application(
            student=request.user,
            project=serializer.validated_data['project'],
            application_message=serializer.validated_data['application_message'],
            preferred_role=serializer.validated_data.get('preferred_role', ''),
        )
        return Response(ProjectApplicationSerializer(app).data, status=status.HTTP_201_CREATED)


class MyApplicationsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        qs = ProjectApplication.objects.filter(student=request.user).select_related('project', 'student__profile')
        return Response(ProjectApplicationSerializer(qs, many=True).data)


class ReviewableApplicationsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if request.user.role == User.Role.ADMIN:
            qs = ProjectApplication.objects.all()
        else:
            qs = ProjectApplication.objects.filter(project__owner=request.user)
        qs = qs.select_related('project', 'student__profile')
        return Response(ProjectApplicationSerializer(qs, many=True).data)


class WithdrawApplicationView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, app_id):
        app = get_object_or_404(ProjectApplication, id=app_id)
        updated = withdraw_application(app, request.user)
        return Response(ProjectApplicationSerializer(updated).data)


class AcceptApplicationView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, app_id):
        app = get_object_or_404(ProjectApplication, id=app_id)
        comment = request.data.get('reviewer_comment', '')
        updated = accept_application(app, request.user, comment=comment)
        return Response(ProjectApplicationSerializer(updated).data)


class RejectApplicationView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, app_id):
        app = get_object_or_404(ProjectApplication, id=app_id)
        comment = request.data.get('reviewer_comment', '')
        updated = reject_application(app, request.user, comment=comment)
        return Response(ProjectApplicationSerializer(updated).data)
