from django.urls import path
from .views import (
    AcceptApplicationView,
    MyApplicationsView,
    RejectApplicationView,
    ReviewableApplicationsView,
    SubmitApplicationView,
    WithdrawApplicationView,
)

urlpatterns = [
    path('', SubmitApplicationView.as_view(), name='application-submit'),
    path('me/', MyApplicationsView.as_view(), name='application-mine'),
    path('review/', ReviewableApplicationsView.as_view(), name='application-review-list'),
    path('<int:app_id>/withdraw/', WithdrawApplicationView.as_view(), name='application-withdraw'),
    path('<int:app_id>/accept/', AcceptApplicationView.as_view(), name='application-accept'),
    path('<int:app_id>/reject/', RejectApplicationView.as_view(), name='application-reject'),
]
