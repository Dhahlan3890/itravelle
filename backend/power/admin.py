from django.contrib import admin
from .models import CustomFieldDefinition, CustomFieldValue, Attachment, SavedView


@admin.register(CustomFieldDefinition)
class CustomFieldDefinitionAdmin(admin.ModelAdmin):
    list_display = ['key', 'label', 'field_type', 'target_content_type',
                    'organization', 'is_required', 'is_active', 'position']
    list_filter = ['field_type', 'is_active', 'is_required', 'target_content_type', 'organization']
    search_fields = ['key', 'label']


@admin.register(CustomFieldValue)
class CustomFieldValueAdmin(admin.ModelAdmin):
    list_display = ['definition', 'content_type', 'object_id', 'display_value']
    list_filter = ['definition', 'content_type']
    search_fields = ['value_text']
    raw_id_fields = ['definition']


@admin.register(Attachment)
class AttachmentAdmin(admin.ModelAdmin):
    list_display = ['filename', 'content_type', 'object_id', 'organization',
                    'uploaded_by', 'size_bytes', 'created_at']
    list_filter = ['content_type', 'organization']
    search_fields = ['filename', 'title', 'description']


@admin.register(SavedView)
class SavedViewAdmin(admin.ModelAdmin):
    list_display = ['name', 'target_content_type', 'owner', 'organization',
                    'is_default', 'shared_with_org']
    list_filter = ['target_content_type', 'shared_with_org', 'is_default', 'organization']
    search_fields = ['name', 'description']
