from django.urls import path
from .views import ConversationListCreateView, MessageListCreateView, UnreadCountView

urlpatterns = [
    path('', ConversationListCreateView.as_view()),
    path('unread/', UnreadCountView.as_view()),
    path('<int:pk>/messages/', MessageListCreateView.as_view()),
]