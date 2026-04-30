from django.urls import path
from . import views, views_ai

urlpatterns = [
    # AI / integrations
    path('ai/status/', views_ai.ai_status),
    path('ai/search-flights/', views_ai.ai_search_flights),
    path('ai/search-hotels/', views_ai.ai_search_hotels),
    path('ai/trips/<int:pk>/save-services/', views_ai.ai_save_to_trip),
    path('fx/fetch/', views_ai.fx_fetch),

    # Trips
    path('trips/', views.trip_list),
    path('trips/<int:pk>/', views.trip_detail),
    path('trips/<int:pk>/recalc/', views.trip_recalc),
    path('trips/<int:pk>/duplicate/', views.trip_duplicate),

    # Services (nested under trip, plus direct edit/delete)
    path('trips/<int:pk>/services/', views.trip_services),
    path('trips/<int:pk>/services/reorder/', views.service_reorder),
    path('services/<int:pk>/', views.service_detail),

    # Manual Quotes (L3)
    path('manual-quotes/', views.manual_quote_list),
    path('manual-quotes/<int:pk>/', views.manual_quote_detail),
    path('manual-quotes/<int:pk>/parse/', views.manual_quote_parse),
    path('manual-quotes/<int:pk>/import/', views.manual_quote_import),

    # Hotels & Suppliers (per-org)
    path('hotels/', views.hotel_list),
    path('hotels/<int:pk>/', views.hotel_detail),
    path('suppliers/', views.supplier_list),
    path('suppliers/<int:pk>/', views.supplier_detail),
]
