from django.contrib import admin
from .models import Trip, Service, ManualQuote


class ServiceInline(admin.TabularInline):
    model = Service
    extra = 0
    fields = ['position', 'service_type', 'title', 'start_date', 'end_date',
              'cost_total', 'sell_total', 'status']
    readonly_fields = ['cost_total', 'sell_total']


@admin.register(Trip)
class TripAdmin(admin.ModelAdmin):
    list_display = ['reference', 'name', 'organization', 'client_org', 'status',
                    'start_date', 'end_date', 'total_sell', 'owner']
    list_filter = ['status', 'organization']
    search_fields = ['reference', 'name']
    date_hierarchy = 'start_date'
    inlines = [ServiceInline]


@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):
    list_display = ['trip', 'service_type', 'title', 'layer', 'start_date',
                    'cost_total', 'sell_total', 'status']
    list_filter = ['service_type', 'layer', 'status']
    search_fields = ['title', 'supplier_name']


@admin.register(ManualQuote)
class ManualQuoteAdmin(admin.ModelAdmin):
    list_display = ['pk', 'trip', 'organization', 'status', 'created_by', 'created_at']
    list_filter = ['status', 'organization']
