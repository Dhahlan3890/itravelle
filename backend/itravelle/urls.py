from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include('accounts.urls')),
    path('api/core/', include('core.urls')),
    path('api/crm/', include('crm.urls')),
    path('api/power/', include('power.urls')),
    path('api/ops/', include('ops.urls')),
    path('api/leads/', include('leads.urls')),
    path('api/finance/', include('finance.urls')),

    # Service engines (one URL root per service type)
    path('api/services/flight/',        include('service_engines.services_flight.urls')),
    path('api/services/accommodation/', include('service_engines.services_accommodation.urls')),
    path('api/services/transfer/',      include('service_engines.services_transfer.urls')),
    path('api/services/tour/',          include('service_engines.services_tour.urls')),
    path('api/services/cruise/',        include('service_engines.services_cruise.urls')),
    path('api/services/rental-car/',    include('service_engines.services_rental_car.urls')),
    path('api/services/train/',         include('service_engines.services_train.urls')),
    path('api/services/visa/',          include('service_engines.services_visa.urls')),
    path('api/services/insurance/',     include('service_engines.services_insurance.urls')),
    path('api/services/restaurant/',    include('service_engines.services_restaurant.urls')),
    path('api/services/activity/',      include('service_engines.services_activity.urls')),
    path('api/services/meeting/',       include('service_engines.services_meeting.urls')),
    path('api/services/event/',         include('service_engines.services_event.urls')),
    path('api/services/package/',       include('service_engines.services_package.urls')),
    path('api/services/ferry/',         include('service_engines.services_ferry.urls')),
    path('api/services/guide/',         include('service_engines.services_guide.urls')),

    path('api/', include('api.urls')),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
