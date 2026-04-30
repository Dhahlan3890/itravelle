from django.urls import path
from . import views

urlpatterns = [
    path('', views.lead_list),
    path('travelers/', views.traveler_list),
    path('travelers/<int:pk>/', views.traveler_detail),
    path('<int:pk>/', views.lead_detail),
]
