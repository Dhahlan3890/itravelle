from django.urls import path
from . import views

urlpatterns = [
    # Clients
    path('clients/', views.client_list),
    path('clients/<int:pk>/', views.client_detail),
    path('clients/<int:pk>/sub-clients/', views.client_sub_clients),

    # SubClients
    path('sub-clients/<int:pk>/', views.sub_client_detail),

    # Requestors
    path('requestors/', views.requestor_list),
    path('requestors/<int:pk>/', views.requestor_detail),
    path('requestors/<int:pk>/attach/', views.requestor_attach),
]
