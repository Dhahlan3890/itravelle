from rest_framework import serializers
from .models import Client, SubClient, Requestor


class RequestorSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(read_only=True)

    class Meta:
        model = Requestor
        fields = [
            'id', 'organization', 'first_name', 'last_name', 'full_name',
            'email', 'phone', 'title', 'job_title', 'preferences',
            'clients', 'sub_clients',
            'is_active', 'notes', 'created_at', 'updated_at',
        ]


class SubClientSerializer(serializers.ModelSerializer):
    client_name = serializers.CharField(source='client.name', read_only=True)
    currency_code = serializers.SerializerMethodField()
    resolved_currency_code = serializers.SerializerMethodField()

    def get_currency_code(self, obj):
        return obj.currency.code if obj.currency_id else None

    class Meta:
        model = SubClient
        fields = [
            'id', 'client', 'client_name', 'name', 'code', 'is_active',
            'currency', 'currency_code', 'resolved_currency_code',
            'default_markup_percent',
            'email', 'phone', 'address', 'notes',
            'created_at', 'updated_at',
        ]

    def get_resolved_currency_code(self, obj):
        c = obj.resolved_currency
        return c.code if c else None


class ClientListSerializer(serializers.ModelSerializer):
    currency_code = serializers.SerializerMethodField()
    owner_username = serializers.CharField(source='owner.username', read_only=True)
    code = serializers.CharField(required=False, allow_blank=True, max_length=40, default='')

    def get_currency_code(self, obj):
        return obj.currency.code if obj.currency_id else None
    sub_client_count = serializers.IntegerField(source='sub_clients.count', read_only=True)
    requestor_count = serializers.IntegerField(source='requestors.count', read_only=True)
    trip_count = serializers.IntegerField(source='trips.count', read_only=True)

    class Meta:
        model = Client
        fields = [
            'id', 'organization', 'owner', 'owner_username',
            'name', 'client_type', 'code', 'status',
            'currency', 'currency_code', 'default_markup_percent',
            'credit_limit', 'payment_terms_days',
            'email', 'phone', 'website', 'country', 'country_code',
            'tags', 'sub_client_count', 'requestor_count', 'trip_count',
            'created_at', 'updated_at',
        ]


class ClientDetailSerializer(ClientListSerializer):
    sub_clients = SubClientSerializer(many=True, read_only=True)
    requestors = RequestorSerializer(many=True, read_only=True)

    class Meta(ClientListSerializer.Meta):
        fields = ClientListSerializer.Meta.fields + [
            'address', 'metadata', 'notes',
            'sub_clients', 'requestors',
        ]
