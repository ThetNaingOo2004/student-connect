from django.urls import path
from .views import ProjectMatchDetailView, RecommendedProjectsView

urlpatterns = [
    path('projects/', RecommendedProjectsView.as_view(), name='matching-projects'),
    path('projects/<int:project_id>/', ProjectMatchDetailView.as_view(), name='matching-project-detail'),
]
