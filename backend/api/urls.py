from django.urls import path
from .views import FileUploadView, SearchEventView,task_status


urlpatterns = [
    path('upload/', FileUploadView.as_view()),
    path('search/', SearchEventView.as_view()),
   path('task-status/<str:task_id>/', task_status, name='task-status'),
]
