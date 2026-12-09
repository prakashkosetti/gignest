from django.urls import path
from .views import DashboardView, FreelancerGigListView, FreelancerOrderAdvanceView, FreelancerOrderListView

urlpatterns = [
    path('gigs/', FreelancerGigListView.as_view()),
    path('orders/', FreelancerOrderListView.as_view()),
    path('orders/<int:pk>/', FreelancerOrderAdvanceView.as_view()),
    path('dashboard/', DashboardView.as_view()),
]
