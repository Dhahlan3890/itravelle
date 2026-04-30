from rest_framework import serializers
from .models import Currency, ExchangeRate, Airport, Country, City, Prompt, PromptVersion


class CurrencySerializer(serializers.ModelSerializer):
    class Meta:
        model = Currency
        fields = ['id', 'code', 'name', 'symbol', 'is_active']


class ExchangeRateSerializer(serializers.ModelSerializer):
    from_code = serializers.CharField(source='from_currency.code', read_only=True)
    to_code = serializers.CharField(source='to_currency.code', read_only=True)

    class Meta:
        model = ExchangeRate
        fields = ['id', 'from_currency', 'to_currency', 'from_code', 'to_code',
                  'rate', 'effective_date', 'source', 'created_at']


class AirportSerializer(serializers.ModelSerializer):
    type_label = serializers.CharField(source='get_airport_type_display', read_only=True)

    class Meta:
        model = Airport
        fields = ['id', 'iata', 'icao', 'name', 'city', 'country', 'country_code',
                  'timezone', 'is_active', 'airport_type', 'type_label',
                  'airlines', 'closest_main_iata']


class CountrySerializer(serializers.ModelSerializer):
    city_count = serializers.IntegerField(read_only=True)
    airport_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Country
        fields = ['id', 'code', 'name', 'region', 'currency_code', 'city_count', 'airport_count']


class CitySerializer(serializers.ModelSerializer):
    country_name = serializers.CharField(source='country.name', read_only=True)
    country_code = serializers.CharField(source='country.code', read_only=True)
    airport_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = City
        fields = ['id', 'country', 'country_name', 'country_code', 'name',
                  'primary_airport_iata', 'airport_count']


class PromptVersionSerializer(serializers.ModelSerializer):
    class Meta:
        model = PromptVersion
        fields = ['id', 'prompt', 'version', 'body', 'variables', 'notes',
                  'is_live', 'created_by', 'created_at']
        read_only_fields = ['created_by', 'created_at']


class PromptSerializer(serializers.ModelSerializer):
    live_version = serializers.SerializerMethodField()
    version_count = serializers.IntegerField(source='versions.count', read_only=True)

    class Meta:
        model = Prompt
        fields = ['id', 'key', 'name', 'description', 'provider', 'model',
                  'is_active', 'live_version', 'version_count', 'created_at']

    def get_live_version(self, obj):
        v = obj.live_version
        return PromptVersionSerializer(v).data if v else None
