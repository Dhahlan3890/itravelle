from django.contrib import admin
from .models import Currency, ExchangeRate, Airport, Prompt, PromptVersion


@admin.register(Currency)
class CurrencyAdmin(admin.ModelAdmin):
    list_display = ['code', 'name', 'symbol', 'is_active']
    search_fields = ['code', 'name']
    list_filter = ['is_active']


@admin.register(ExchangeRate)
class ExchangeRateAdmin(admin.ModelAdmin):
    list_display = ['from_currency', 'to_currency', 'rate', 'effective_date', 'source']
    list_filter = ['from_currency', 'to_currency', 'source']
    date_hierarchy = 'effective_date'


@admin.register(Airport)
class AirportAdmin(admin.ModelAdmin):
    list_display = ['iata', 'name', 'city', 'country', 'is_active']
    search_fields = ['iata', 'icao', 'name', 'city', 'country']
    list_filter = ['country_code', 'is_active']


class PromptVersionInline(admin.TabularInline):
    model = PromptVersion
    extra = 0
    fields = ['version', 'is_live', 'notes', 'created_at']
    readonly_fields = ['created_at']


@admin.register(Prompt)
class PromptAdmin(admin.ModelAdmin):
    list_display = ['key', 'name', 'provider', 'model', 'is_active']
    list_filter = ['provider', 'is_active']
    search_fields = ['key', 'name']
    inlines = [PromptVersionInline]


@admin.register(PromptVersion)
class PromptVersionAdmin(admin.ModelAdmin):
    list_display = ['prompt', 'version', 'is_live', 'created_by', 'created_at']
    list_filter = ['is_live', 'prompt']
