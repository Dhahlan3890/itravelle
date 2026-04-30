from django.contrib import admin

from .models import Lead


@admin.register(Lead)
class LeadAdmin(admin.ModelAdmin):
    list_display = ('name', 'organization', 'status', 'client', 'city', 'country', 'pax', 'start_date', 'end_date', 'currency', 'created_at')
    list_filter = ('status', 'currency', 'organization')
    search_fields = ('name', 'city', 'country', 'notes')
    raw_id_fields = ('organization', 'owner', 'client', 'sub_account', 'contact')
    readonly_fields = ('created_at', 'updated_at')
