from rest_framework import serializers

from .models import Lead, Traveler


class LeadSerializer(serializers.ModelSerializer):
    # Read-only expansions for the table view
    client_name = serializers.SerializerMethodField(read_only=True)
    sub_account_name = serializers.SerializerMethodField(read_only=True)
    contact_name = serializers.SerializerMethodField(read_only=True)
    status_label = serializers.CharField(source='get_status_display', read_only=True)

    def get_client_name(self, obj):
        return obj.client.name if obj.client else ''

    def get_sub_account_name(self, obj):
        return obj.sub_account.name if obj.sub_account else ''

    class Meta:
        model = Lead
        fields = [
            'id',
            'organization',
            'owner',
            'name',
            'status', 'status_label',
            'client', 'client_name',
            'sub_account', 'sub_account_name',
            'contact', 'contact_name',
            'country', 'city',
            'pax',
            'start_date', 'end_date',
            'currency',
            'estimated_value',
            'notes',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_contact_name(self, obj):
        if not obj.contact:
            return ''
        full = f'{obj.contact.first_name} {obj.contact.last_name}'.strip()
        return full or obj.contact.email or ''


class TravelerSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(read_only=True)
    type_label = serializers.CharField(source='get_traveler_type_display', read_only=True)
    status_label = serializers.CharField(source='get_status_display', read_only=True)
    lead_name = serializers.SerializerMethodField(read_only=True)

    def get_lead_name(self, obj):
        return obj.lead.name if obj.lead_id else ''

    class Meta:
        model = Traveler
        fields = [
            'id', 'lead', 'lead_name',
            'first_name', 'last_name', 'full_name',
            'traveler_type', 'type_label',
            'status', 'status_label',
            'is_main',
            'email', 'phone',
            'nationality', 'passport_number', 'passport_expiry',
            'date_of_birth',
            'notes',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
