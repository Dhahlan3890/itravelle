from rest_framework import serializers
from .models import Trip, Service, ManualQuote, Hotel, Supplier


class ServiceSerializer(serializers.ModelSerializer):
    currency_code = serializers.SerializerMethodField()
    resolved_currency_code = serializers.SerializerMethodField()

    def get_currency_code(self, obj):
        return obj.currency.code if obj.currency_id else None

    def get_resolved_currency_code(self, obj):
        c = obj.resolved_currency
        return c.code if c else None

    class Meta:
        model = Service
        fields = [
            'id', 'trip', 'service_type', 'layer',
            'title', 'description', 'supplier_name',
            'details', 'legs',
            'start_date', 'end_date',
            'pax_adults', 'pax_children', 'pax_infants',
            'currency', 'currency_code', 'resolved_currency_code',
            'cost_unit', 'cost_quantity', 'cost_total',
            'markup_percent', 'sell_total', 'exchange_rate',
            'ai_generated', 'source', 'source_ref', 'raw_response',
            'position', 'status', 'notes',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['cost_total', 'sell_total', 'created_at', 'updated_at']


class TripListSerializer(serializers.ModelSerializer):
    """Compact — used in list views."""
    currency_code = serializers.SerializerMethodField()
    resolved_currency_code = serializers.SerializerMethodField()

    def get_currency_code(self, obj):
        return obj.currency.code if obj.currency_id else None
    client_org_name = serializers.CharField(source='client_org.name', read_only=True)
    client_name = serializers.CharField(source='client.name', read_only=True)
    sub_client_name = serializers.CharField(source='sub_client.name', read_only=True)
    requestor_name = serializers.CharField(source='requestor.full_name', read_only=True)
    owner_username = serializers.CharField(source='owner.username', read_only=True)
    service_count = serializers.IntegerField(source='services.count', read_only=True)
    nights = serializers.IntegerField(read_only=True)
    pax_total = serializers.IntegerField(read_only=True)

    class Meta:
        model = Trip
        fields = [
            'id', 'reference', 'name', 'status',
            'organization', 'client_org', 'client_org_name',
            'client', 'client_name',
            'sub_client', 'sub_client_name',
            'requestor', 'requestor_name',
            'owner', 'owner_username',
            'start_date', 'end_date', 'nights',
            'pax_adults', 'pax_children', 'pax_infants', 'pax_total',
            'destinations', 'currency', 'currency_code', 'resolved_currency_code',
            'total_cost', 'total_sell', 'markup_percent',
            'tags', 'service_count',
            'created_at', 'updated_at',
        ]

    def get_resolved_currency_code(self, obj):
        c = obj.resolved_currency
        return c.code if c else None


class TripDetailSerializer(TripListSerializer):
    """Full — includes nested services."""
    services = ServiceSerializer(many=True, read_only=True)

    class Meta(TripListSerializer.Meta):
        fields = TripListSerializer.Meta.fields + ['description', 'metadata', 'services']


class ManualQuoteSerializer(serializers.ModelSerializer):
    class Meta:
        model = ManualQuote
        fields = [
            'id', 'trip', 'organization', 'created_by',
            'raw_input', 'parsed_json', 'parse_error',
            'prompt_key', 'prompt_version',
            'status', 'imported_service_ids',
            'created_at', 'updated_at',
        ]
        read_only_fields = [
            'parsed_json', 'parse_error', 'prompt_key', 'prompt_version',
            'status', 'imported_service_ids', 'created_by',
            'created_at', 'updated_at',
        ]


class HotelSerializer(serializers.ModelSerializer):
    default_currency_code = serializers.CharField(source='default_currency.code', read_only=True)

    class Meta:
        model = Hotel
        fields = [
            'id', 'organization', 'name', 'chain', 'stars', 'city',
            'default_currency', 'default_currency_code',
            'phone', 'email', 'address', 'notes', 'is_active',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['organization', 'created_at', 'updated_at']


class SupplierSerializer(serializers.ModelSerializer):
    default_currency_code = serializers.CharField(source='default_currency.code', read_only=True)
    type_label = serializers.CharField(source='get_type_display', read_only=True)

    class Meta:
        model = Supplier
        fields = [
            'id', 'organization', 'name', 'type', 'type_label',
            'default_currency', 'default_currency_code',
            'credit_terms_days', 'tax_id',
            'contact_name', 'contact_phone', 'contact_email',
            'payment_terms_note', 'address', 'bank_details',
            'is_active',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['organization', 'created_at', 'updated_at']


# ---------------------------------------------------------------------------
# Re-exports — canonical import surface per AGENTS.md.
# Source serializers still live in crm/, leads/, power/.
# ---------------------------------------------------------------------------

from crm.serializers import (  # noqa: E402, F401
    ClientListSerializer,
    ClientDetailSerializer,
    SubClientSerializer,
    RequestorSerializer,
)
from leads.serializers import LeadSerializer  # noqa: E402, F401
from power.serializers import (  # noqa: E402, F401
    CustomFieldDefinitionSerializer,
    CustomFieldValueSerializer,
    AttachmentSerializer,
    SavedViewSerializer,
)
