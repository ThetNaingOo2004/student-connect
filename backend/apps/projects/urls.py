from django.urls import path
from .views import ProjectCategoryListView, ProjectCreateView, ProjectDetailView, ProjectListView

urlpatterns = [
    path('categories/', ProjectCategoryListView.as_view(), name='project-categories'),
    path('create/', ProjectCreateView.as_view(), name='project-create'),
    path('', ProjectListView.as_view(), name='project-list'),
    path('<int:pk>/', ProjectDetailView.as_view(), name='project-detail'),
]
