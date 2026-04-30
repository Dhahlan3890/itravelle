from django.urls import path

from . import views

urlpatterns = [
    path('', views.line_item_list),
    path('<int:pk>/', views.line_item_detail),
]
