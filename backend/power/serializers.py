from rest_framework import serializers
from django.contrib.contenttypes.models import ContentType

from .models import CustomFieldDefinition, CustomFieldValue, Attachment, SavedView


# ---------- helpers ---------------------------------------------------------

class ContentTypeField(serializers.Field):
    """
    Accepts either 'app_label.model' (e.g. 'api.trip') or a numeric pk.
    Outputs the 'app_label.model' string.
    """
    def to_representation(self, ct):
        if ct is None:
            return None
        return f'{ct.app_label}.{ct.model}'

    def to_internal_value(self, data):
        if isinstance(data, int) or (isinstance(data, str) and data.isdigit()):
            try:
                return ContentType.objects.get(pk=int(data))
            except ContentType.DoesNotExist:
                raise serializers.ValidationError(f'ContentType pk={data} not found')
        if isinstance(data, str) and '.' in data:
            app_label, model = data.split('.', 1)
            try:
                return ContentType.objects.get(app_label=app_label, model=model)
            except ContentType.DoesNotExist:
                raise serializers.ValidationError(f"ContentType '{data}' not found")
        raise serializers.ValidationError("target must be 'app_label.model' or a pk")


# ---------- Custom Fields ---------------------------------------------------

class CustomFieldDefinitionSerializer(serializers.ModelSerializer):
    target = ContentTypeField(source='target_content_type')
    target_model = serializers.SerializerMethodField()

    def get_target_model(self, obj):
        ct = obj.target_content_type
        return f'{ct.app_label}.{ct.model}'

    class Meta:
        model = CustomFieldDefinition
        fields = [
            'id', 'organization', 'target', 'target_model',
            'key', 'label', 'field_type', 'help_text',
            'options', 'is_required', 'is_active', 'position',
            'default_value',
            'created_at', 'updated_at',
        ]


class CustomFieldValueSerializer(serializers.ModelSerializer):
    target = ContentTypeField(source='content_type')
    definition_key = serializers.CharField(source='definition.key', read_only=True)
    definition_label = serializers.CharField(source='definition.label', read_only=True)
    field_type = serializers.CharField(source='definition.field_type', read_only=True)
    value = serializers.SerializerMethodField()

    def get_value(self, obj):
        return obj.display_value

    class Meta:
        model = CustomFieldValue
        fields = [
            'id', 'definition', 'definition_key', 'definition_label', 'field_type',
            'target', 'object_id',
            'value',
            'value_text', 'value_number', 'value_boolean',
            'value_date', 'value_datetime', 'value_json',
            'created_at', 'updated_at',
        ]
        read_only_fields = [
            'value_text', 'value_number', 'value_boolean',
            'value_date', 'value_datetime', 'value_json',
        ]


# ---------- Attachments -----------------------------------------------------

class AttachmentSerializer(serializers.ModelSerializer):
    target = ContentTypeField(source='content_type')
    uploaded_by_username = serializers.CharField(source='uploaded_by.username', read_only=True)
    file_url = serializers.SerializerMethodField()

    def get_file_url(self, obj):
        if not obj.file:
            return None
        request = self.context.get('request')
        try:
            url = obj.file.url
        except Exception:
            return None
        return request.build_absolute_uri(url) if request else url

    class Meta:
        model = Attachment
        fields = [
            'id', 'organization', 'uploaded_by', 'uploaded_by_username',
            'target', 'object_id',
            'file', 'file_url', 'filename', 'mime_type', 'size_bytes',
            'title', 'description', 'tags',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['filename', 'mime_type', 'size_bytes']


# ---------- Saved Views -----------------------------------------------------

class SavedViewSerializer(serializers.ModelSerializer):
    target = ContentTypeField(source='target_content_type')
    owner_username = serializers.CharField(source='owner.username', read_only=True)

    class Meta:
        model = SavedView
        fields = [
            'id', 'organization', 'owner', 'owner_username',
            'target', 'name', 'slug', 'description',
            'config', 'is_default', 'shared_with_org',
            'created_at', 'updated_at',
        ]
