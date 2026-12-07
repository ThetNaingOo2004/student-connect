from django.urls import path
from .views import (
    MyTeamsListView,
    TeamAnnouncementListCreateView,
    TeamFileDownloadView,
    TeamFileListCreateView,
    TeamLinkDeleteView,
    TeamLinkListCreateView,
    TeamMessageListCreateView,
    TeamOverviewView,
    TeamTaskDetailView,
    TeamTaskListCreateView,
)

urlpatterns = [
    path('', MyTeamsListView.as_view(), name='team-list'),
    path('<int:project_id>/', TeamOverviewView.as_view(), name='team-overview'),
    path('<int:project_id>/messages/', TeamMessageListCreateView.as_view(), name='team-messages'),
    path('<int:project_id>/tasks/', TeamTaskListCreateView.as_view(), name='team-tasks'),
    path('<int:project_id>/tasks/<int:task_id>/', TeamTaskDetailView.as_view(), name='team-task-detail'),
    path('<int:project_id>/files/', TeamFileListCreateView.as_view(), name='team-files'),
    path('<int:project_id>/files/<int:file_id>/', TeamFileDownloadView.as_view(), name='team-file-detail'),
    path('<int:project_id>/links/', TeamLinkListCreateView.as_view(), name='team-links'),
    path('<int:project_id>/links/<int:link_id>/', TeamLinkDeleteView.as_view(), name='team-link-delete'),
    path('<int:project_id>/announcements/', TeamAnnouncementListCreateView.as_view(), name='team-announcements'),
]
