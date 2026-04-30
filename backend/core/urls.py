from django.urls import path
from . import views

urlpatterns = [
    # Currencies
    path('currencies/', views.currency_list),
    path('currencies/<int:pk>/', views.currency_detail),

    # Exchange rates
    path('rates/', views.rate_list),
    path('rates/convert/', views.rate_convert),

    # Countries + Cities
    path('countries/', views.country_list),
    path('countries/<int:pk>/', views.country_detail),
    path('cities/', views.city_list),
    path('cities/<int:pk>/', views.city_detail),

    # Airports
    path('airports/', views.airport_list),
    path('airports/<int:pk>/', views.airport_detail),

    # Prompts
    path('prompts/', views.prompt_list),
    path('prompts/<int:pk>/', views.prompt_detail),
    path('prompts/<int:pk>/versions/', views.prompt_versions),
    path('prompts/<int:pk>/versions/<int:version_pk>/activate/', views.prompt_version_activate),
]
