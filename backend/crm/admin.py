from django.contrib import admin
from .models import Client, SubClient, Requestor


class SubClientInline(admin.TabularInline):
    model = SubClient
    extra = 0
    fields = ['name', 'code', 'currency', 'default_markup_percent', 'is_active']


@admin.register(Client)
class ClientAdmin(admin.ModelAdmin):
    list_display = ['name', 'code', 'organization', 'client_type', 'status',
                    'currency', 'owner', 'created_at']
    list_filter = ['client_type', 'status', 'organization']
    search_fields = ['name', 'code', 'email', 'phone']
    inlines = [SubClientInline]


@admin.register(SubClient)
class SubClientAdmin(admin.ModelAdmin):
    list_display = ['name', 'client', 'code', 'currency', 'is_active']
    list_filter = ['is_active', 'client']
    search_fields = ['name', 'code']


@admin.register(Requestor)
class RequestorAdmin(admin.ModelAdmin):
    list_display = ['full_name', 'email', 'phone', 'organization', 'is_active']
    list_filter = ['is_active', 'organization']
    search_fields = ['first_name', 'last_name', 'email', 'phone']
    filter_horizontal = ['clients', 'sub_clients']
