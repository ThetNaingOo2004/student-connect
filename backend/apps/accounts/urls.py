from django.urls import path
from .views import (
    FollowToggleView,
    FollowersListView,
    FollowingListView,
    InterestListView,
    MyProfileView,
    PublicProfileView,
    RoleOptionListView,
    SkillListView,
)

urlpatterns = [
    path('students/me/', MyProfileView.as_view(), name='student-me'),
    path('students/<int:user_id>/', PublicProfileView.as_view(), name='student-detail'),
    path('students/<int:user_id>/follow/', FollowToggleView.as_view(), name='student-follow'),
    path('students/<int:user_id>/followers/', FollowersListView.as_view(), name='student-followers'),
    path('students/<int:user_id>/following/', FollowingListView.as_view(), name='student-following'),
    path('skills/', SkillListView.as_view(), name='skill-list'),
    path('interests/', InterestListView.as_view(), name='interest-list'),
    path('roles/', RoleOptionListView.as_view(), name='role-list'),
]
