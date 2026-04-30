from django.urls import path
from . import views

urlpatterns = [
    # Health
    path('health/', views.health),

    # Auth
    path('auth/register/', views.register),
    path('auth/login/', views.login),
    path('auth/refresh/', views.refresh_token),
    path('auth/me/', views.me),
    path('auth/accept-invite/<uuid:token>/', views.accept_invite),

    # Organizations — static paths must come before <int:pk>
    path('orgs/', views.org_list),
    path('orgs/create-with-user/', views.create_org_with_user),
    path('orgs/<int:pk>/', views.org_detail),
    path('orgs/<int:pk>/users/', views.org_users),
    path('orgs/<int:pk>/users/invite/', views.invite_or_create_user),

    # Users
    path('users/<int:pk>/', views.user_detail),
]
