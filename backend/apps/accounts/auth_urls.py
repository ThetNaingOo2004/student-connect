from django.urls import path
from .views import (
    LogoutView,
    MeView,
    RegisterView,
    ResendVerificationView,
    ThrottledTokenObtainPairView,
    ThrottledTokenRefreshView,
    VerifyEmailView,
)

urlpatterns = [
    path('register/', RegisterView.as_view(), name='auth-register'),
    path('login/', ThrottledTokenObtainPairView.as_view(), name='auth-login'),
    path('refresh/', ThrottledTokenRefreshView.as_view(), name='auth-refresh'),
    path('logout/', LogoutView.as_view(), name='auth-logout'),
    path('verify-email/', VerifyEmailView.as_view(), name='auth-verify-email'),
    path('resend-verification/', ResendVerificationView.as_view(), name='auth-resend-verification'),
    path('me/', MeView.as_view(), name='auth-me'),
]
