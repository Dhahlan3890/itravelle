from django.urls import path
from . import views

urlpatterns = [
    # Dashboard
    path('dashboard/', views.dashboard, name='ops-dashboard'),

    # Organization management
    path('orgs/', views.org_list, name='ops-orgs'),
    path('orgs/<int:pk>/activate/', views.org_activate, name='ops-org-activate'),
    path('orgs/<int:pk>/deactivate/', views.org_deactivate, name='ops-org-deactivate'),
    path('orgs/<int:pk>/features/', views.org_features, name='ops-org-features'),

    # User approval
    path('users/pending/', views.pending_users, name='ops-pending-users'),
    path('users/<int:pk>/approve/', views.approve_user, name='ops-approve-user'),
    path('users/<int:pk>/suspend/', views.suspend_user, name='ops-suspend-user'),

    # Prompt test-run
    path('prompts/<int:pk>/test/', views.prompt_test_run, name='ops-prompt-test'),

    # FX batch refresh
    path('fx/refresh/', views.fx_batch_refresh, name='ops-fx-refresh'),
]
