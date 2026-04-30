from django.db import models
from django.conf import settings
from django.contrib.contenttypes.fields import GenericForeignKey
from django.contrib.contenttypes.models import ContentType

from core.models import TimestampedModel


# ---------- Custom Fields ---------------------------------------------------

class CustomFieldDefinition(TimestampedModel):
    """
    User-defined field attachable to any entity (Trip, Service, Client, ...).
    Scoped to an organization + a target model (via ContentType).
    """
    FIELD_TYPES = [
        ('text', 'Text'),
        ('textarea', 'Text area'),
        ('number', 'Number'),
        ('decimal', 'Decimal'),
        ('boolean', 'Boolean'),
        ('date', 'Date'),
        ('datetime', 'Datetime'),
        ('select', 'Select'),
        ('multi_select', 'Multi-select'),
        ('url', 'URL'),
        ('email', 'Email'),
        ('json', 'JSON'),
    ]

    organization = models.ForeignKey(
        'accounts.Organization', on_delete=models.CASCADE,
        related_name='custom_field_definitions',
    )
    target_content_type = models.ForeignKey(ContentType, on_delete=models.CASCADE)

    key = models.SlugField(max_length=80)             # e.g. 'pnr_code'
    label = models.CharField(max_length=200)          # e.g. 'PNR Code'
    field_type = models.CharField(max_length=20, choices=FIELD_TYPES, default='text')
    help_text = models.CharField(max_length=300, blank=True)

    # For select / multi_select
    options = models.JSONField(default=list, blank=True)  # [{'value':'vip','label':'VIP'}, ...]

    is_required = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    position = models.PositiveIntegerField(default=0)

    default_value = models.JSONField(null=True, blank=True)

    class Meta:
        ordering = ['target_content_type', 'position', 'key']
        unique_together = [('organization', 'target_content_type', 'key')]
        indexes = [
            models.Index(fields=['organization', 'target_content_type', 'is_active']),
        ]

    def __str__(self):
        return f'{self.target_content_type.model}.{self.key} ({self.field_type})'


class CustomFieldValue(TimestampedModel):
    """
    Single value of a CustomFieldDefinition on a specific target row.
    Typed columns (value_text / value_number / value_date / value_json) keep
    filtering fast; value_json also stores select/multi_select payloads.
    """
    definition = models.ForeignKey(
        CustomFieldDefinition, on_delete=models.CASCADE,
        related_name='values',
    )

    # Generic target
    content_type = models.ForeignKey(ContentType, on_delete=models.CASCADE)
    object_id = models.PositiveIntegerField()
    target = GenericForeignKey('content_type', 'object_id')

    value_text = models.TextField(blank=True, default='')
    value_number = models.DecimalField(max_digits=20, decimal_places=6, null=True, blank=True)
    value_boolean = models.BooleanField(null=True, blank=True)
    value_date = models.DateField(null=True, blank=True)
    value_datetime = models.DateTimeField(null=True, blank=True)
    value_json = models.JSONField(null=True, blank=True)

    class Meta:
        unique_together = [('definition', 'content_type', 'object_id')]
        indexes = [
            models.Index(fields=['content_type', 'object_id']),
            models.Index(fields=['definition', 'content_type', 'object_id']),
        ]

    def __str__(self):
        return f'{self.definition.key}={self.display_value} @ {self.content_type.model}#{self.object_id}'

    @property
    def display_value(self):
        ft = self.definition.field_type
        if ft in ('text', 'textarea', 'url', 'email'):
            return self.value_text
        if ft in ('number', 'decimal'):
            return self.value_number
        if ft == 'boolean':
            return self.value_boolean
        if ft == 'date':
            return self.value_date
        if ft == 'datetime':
            return self.value_datetime
        if ft in ('select', 'multi_select', 'json'):
            return self.value_json
        return None

    def set_value(self, raw):
        """Coerce a raw python value into the correct typed column."""
        ft = self.definition.field_type
        # Clear all first
        self.value_text = ''
        self.value_number = None
        self.value_boolean = None
        self.value_date = None
        self.value_datetime = None
        self.value_json = None

        if raw is None or raw == '':
            return

        if ft in ('text', 'textarea', 'url', 'email'):
            self.value_text = str(raw)
        elif ft in ('number', 'decimal'):
            self.value_number = raw
        elif ft == 'boolean':
            self.value_boolean = bool(raw)
        elif ft == 'date':
            self.value_date = raw
        elif ft == 'datetime':
            self.value_datetime = raw
        elif ft in ('select', 'multi_select', 'json'):
            self.value_json = raw


# ---------- Attachments -----------------------------------------------------

def _attachment_upload_path(instance, filename):
    ct = instance.content_type.model if instance.content_type_id else 'misc'
    oid = instance.object_id or 0
    return f'attachments/{ct}/{oid}/{filename}'


class Attachment(TimestampedModel):
    """
    File uploaded and linked to any entity via GenericForeignKey.
    """
    organization = models.ForeignKey(
        'accounts.Organization', on_delete=models.CASCADE,
        related_name='attachments',
    )
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True,
        on_delete=models.SET_NULL, related_name='uploaded_attachments',
    )

    content_type = models.ForeignKey(ContentType, on_delete=models.CASCADE)
    object_id = models.PositiveIntegerField()
    target = GenericForeignKey('content_type', 'object_id')

    file = models.FileField(upload_to=_attachment_upload_path)
    filename = models.CharField(max_length=300)
    mime_type = models.CharField(max_length=120, blank=True)
    size_bytes = models.PositiveBigIntegerField(default=0)

    title = models.CharField(max_length=200, blank=True)
    description = models.TextField(blank=True)
    tags = models.JSONField(default=list, blank=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['content_type', 'object_id']),
            models.Index(fields=['organization', '-created_at']),
        ]

    def __str__(self):
        return f'{self.filename} ({self.size_bytes} bytes)'


# ---------- Saved Views (data toolbar) --------------------------------------

class SavedView(TimestampedModel):
    """
    Persisted table/grid configuration for a specific entity. Backs the
    'data toolbar' — column visibility, filters, sort, column widths, etc.
    Either user-specific (personal) or org-shared (shared_with_org=True).
    """
    organization = models.ForeignKey(
        'accounts.Organization', on_delete=models.CASCADE,
        related_name='saved_views',
    )
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True,
        on_delete=models.SET_NULL, related_name='saved_views',
    )
    target_content_type = models.ForeignKey(ContentType, on_delete=models.CASCADE)

    name = models.CharField(max_length=200)
    slug = models.SlugField(max_length=200, blank=True)
    description = models.CharField(max_length=300, blank=True)

    # JSON blob: {filters, sort, visible_columns, column_widths, grouping, ...}
    config = models.JSONField(default=dict)

    is_default = models.BooleanField(default=False)
    shared_with_org = models.BooleanField(default=False)

    class Meta:
        ordering = ['target_content_type', 'name']
        indexes = [
            models.Index(fields=['organization', 'target_content_type']),
            models.Index(fields=['owner', 'target_content_type']),
        ]

    def __str__(self):
        scope = 'org' if self.shared_with_org else f'user#{self.owner_id}'
        return f'{self.name} [{self.target_content_type.model}/{scope}]'
