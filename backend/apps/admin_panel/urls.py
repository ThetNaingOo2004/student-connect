from django.urls import path
from .views import (
    AdminCategoryListCreateView,
    AdminOverviewView,
    AdminProjectListCreateView,
    AdminProjectUpdateView,
    AdminSkillDeleteView,
    AdminSkillListCreateView,
    AdminStudentListView,
    AdminStudentUpdateView,
)

urlpatterns = [
    path('overview/', AdminOverviewView.as_view(), name='admin-overview'),
    path('students/', AdminStudentListView.as_view(), name='admin-students'),
    path('students/<int:user_id>/', AdminStudentUpdateView.as_view(), name='admin-student-update'),
    path('skills/', AdminSkillListCreateView.as_view(), name='admin-skills'),
    path('skills/<int:skill_id>/', AdminSkillDeleteView.as_view(), name='admin-skill-delete'),
    path('categories/', AdminCategoryListCreateView.as_view(), name='admin-categories'),
    path('projects/', AdminProjectListCreateView.as_view(), name='admin-projects'),
    path('projects/<int:project_id>/', AdminProjectUpdateView.as_view(), name='admin-project-update'),
]
