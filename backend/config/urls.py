from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path

def health_check(request):
    return JsonResponse({'status': 'ok', 'service': 'Student Connect API', 'stage': 6})

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/health/', health_check),
    path('api/auth/', include('apps.accounts.auth_urls')),
    path('api/', include('apps.accounts.urls')),
    path('api/projects/', include('apps.projects.urls')),
    path('api/matching/', include('apps.matching.urls')),
    path('api/applications/', include('apps.applications.urls')),
    path('api/teams/', include('apps.teams.urls')),
    path('api/notifications/', include('apps.notifications.urls')),
    path('api/admin/', include('apps.admin_panel.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
