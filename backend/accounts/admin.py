from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import Organization, User, Invitation


@admin.register(Organization)
class OrganizationAdmin(admin.ModelAdmin):
    list_display = ['name', 'org_type', 'is_active', 'parent_org', 'created_at']
    list_filter = ['org_type', 'is_active']
    search_fields = ['name', 'slug']
    prepopulated_fields = {'slug': ('name',)}


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ['username', 'email', 'organization', 'role', 'is_approved', 'is_active']
    list_filter = ['role', 'is_approved', 'organization__org_type']
    fieldsets = BaseUserAdmin.fieldsets + (
        ('iTravelle', {'fields': ('organization', 'role', 'phone', 'job_title', 'avatar', 'is_approved')}),
    )


@admin.register(Invitation)
class InvitationAdmin(admin.ModelAdmin):
    list_display = ['email', 'organization', 'role', 'accepted', 'created_at']
    list_filter = ['accepted', 'role']
