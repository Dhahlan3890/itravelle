from django.urls import path
from . import views

urlpatterns = [
    # Custom field definitions
    path('fields/', views.definition_list, name='power-fields-list'),
    path('fields/<int:pk>/', views.definition_detail, name='power-field-detail'),

    # Values per target row: /api/power/values/api.trip/42/
    path('values/<str:target>/<int:object_id>/', views.target_values, name='power-values'),
    path('values/<int:pk>/delete/', views.value_detail, name='power-value-delete'),

    # Attachments
    path('attachments/', views.attachment_list, name='power-attachments'),
    path('attachments/<int:pk>/', views.attachment_detail, name='power-attachment-detail'),

    # Saved views
    path('saved-views/', views.saved_view_list, name='power-saved-views'),
    path('saved-views/<int:pk>/', views.saved_view_detail, name='power-saved-view-detail'),
]
