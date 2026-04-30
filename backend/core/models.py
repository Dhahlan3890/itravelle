from django.db import models
from django.conf import settings


class TimestampedModel(models.Model):
    """Abstract base with created_at / updated_at — reuse everywhere."""
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class Currency(TimestampedModel):
    """ISO 4217 currency lookup (USD, EUR, LKR, ...)."""
    code = models.CharField(max_length=3, unique=True)  # ISO 4217
    name = models.CharField(max_length=80)
    symbol = models.CharField(max_length=10, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['code']
        verbose_name_plural = 'Currencies'

    def __str__(self):
        return self.code


class ExchangeRate(TimestampedModel):
    """
    FX rate from_currency -> to_currency on a specific date.
    Latest (by effective_date) wins when resolving a rate.
    """
    from_currency = models.ForeignKey(Currency, on_delete=models.CASCADE, related_name='rates_from')
    to_currency = models.ForeignKey(Currency, on_delete=models.CASCADE, related_name='rates_to')
    rate = models.DecimalField(max_digits=18, decimal_places=8)
    effective_date = models.DateField()
    source = models.CharField(max_length=80, blank=True)  # 'manual', 'frankfurter', 'ecb', ...

    class Meta:
        unique_together = [('from_currency', 'to_currency', 'effective_date')]
        ordering = ['-effective_date']
        indexes = [models.Index(fields=['from_currency', 'to_currency', '-effective_date'])]

    def __str__(self):
        return f'{self.from_currency}->{self.to_currency} {self.rate} @ {self.effective_date}'


class Country(TimestampedModel):
    """ISO 3166-1 country lookup with region grouping for itinerary picks."""
    code = models.CharField(max_length=2, unique=True)  # ISO 3166-1 alpha-2
    name = models.CharField(max_length=120)
    region = models.CharField(max_length=120, blank=True)  # e.g. 'Western Europe'
    currency_code = models.CharField(max_length=3, blank=True)  # ISO 4217 (denormalised)

    class Meta:
        ordering = ['name']
        verbose_name_plural = 'Countries'
        indexes = [
            models.Index(fields=['code']),
            models.Index(fields=['region']),
        ]

    def __str__(self):
        return self.name


class City(TimestampedModel):
    """City lookup; primary_airport_iata is a free-text override for the
    Cities page when the user wants to display the city's main airport."""
    country = models.ForeignKey(Country, on_delete=models.CASCADE, related_name='cities')
    name = models.CharField(max_length=120)
    primary_airport_iata = models.CharField(max_length=3, blank=True)

    class Meta:
        ordering = ['name']
        unique_together = [('country', 'name')]
        verbose_name_plural = 'Cities'
        indexes = [
            models.Index(fields=['country', 'name']),
        ]

    def __str__(self):
        return f'{self.name}, {self.country.name}'


class Airport(TimestampedModel):
    """IATA airport lookup for flight legs."""

    AIRPORT_TYPES = [
        ('international', 'International'),
        ('domestic', 'Domestic'),
        ('regional', 'Regional'),
        ('private', 'Private'),
    ]

    iata = models.CharField(max_length=3, unique=True)
    icao = models.CharField(max_length=4, blank=True)
    name = models.CharField(max_length=200)
    city = models.CharField(max_length=120, blank=True)
    country = models.CharField(max_length=120, blank=True)
    country_code = models.CharField(max_length=2, blank=True)
    timezone = models.CharField(max_length=60, blank=True)
    is_active = models.BooleanField(default=True)

    airport_type = models.CharField(
        max_length=20, choices=AIRPORT_TYPES, blank=True,
        help_text='International / Domestic / Regional / Private.',
    )
    airlines = models.JSONField(
        default=list, blank=True,
        help_text='Operating airlines, e.g. ["Emirates","Flydubai"].',
    )
    closest_main_iata = models.CharField(
        max_length=3, blank=True,
        help_text="IATA of the closest main hub (used for small/regional airports).",
    )

    class Meta:
        ordering = ['iata']
        indexes = [
            models.Index(fields=['iata']),
            models.Index(fields=['city']),
            models.Index(fields=['country_code']),
        ]

    def __str__(self):
        return f'{self.iata} — {self.city or self.name}'


class Prompt(TimestampedModel):
    """
    Named AI prompt (e.g. 'manual_quote_parser', 'l1_refine_flight').
    The live version is whichever PromptVersion has is_live=True.
    """
    PROVIDERS = [('gemini', 'Gemini'), ('openai', 'OpenAI'), ('other', 'Other')]

    key = models.SlugField(max_length=80, unique=True)  # e.g. 'manual_quote_parser'
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    provider = models.CharField(max_length=20, choices=PROVIDERS, default='gemini')
    model = models.CharField(max_length=80, blank=True)  # 'gemini-2.5-pro', ...
    is_active = models.BooleanField(default=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True,
        on_delete=models.SET_NULL, related_name='prompts',
    )

    class Meta:
        ordering = ['key']

    def __str__(self):
        return self.key

    @property
    def live_version(self):
        return self.versions.filter(is_live=True).order_by('-version').first()


class PromptVersion(TimestampedModel):
    """Immutable version of a Prompt. Only one version per prompt has is_live=True."""
    prompt = models.ForeignKey(Prompt, on_delete=models.CASCADE, related_name='versions')
    version = models.PositiveIntegerField()
    body = models.TextField()
    variables = models.JSONField(default=list, blank=True)  # ['{{destination}}', '{{nights}}']
    notes = models.TextField(blank=True)
    is_live = models.BooleanField(default=False)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True,
        on_delete=models.SET_NULL, related_name='prompt_versions',
    )

    class Meta:
        unique_together = [('prompt', 'version')]
        ordering = ['-version']

    def __str__(self):
        return f'{self.prompt.key} v{self.version}{" (live)" if self.is_live else ""}'

    def save(self, *args, **kwargs):
        # Ensure only one live version per prompt
        if self.is_live:
            PromptVersion.objects.filter(prompt=self.prompt, is_live=True).exclude(pk=self.pk).update(is_live=False)
        super().save(*args, **kwargs)


# ---------------------------------------------------------------------------
# Service base classes (used by all service_engines/ apps + api.Service)
# ---------------------------------------------------------------------------

class BaseServiceLineItem(TimestampedModel):
    """
    Abstract base for every per-service-type line item in
    `service_engines/<type>/`. Each engine subclass adds type-specific
    fields (airline + flight_number for flights, room_type + nights for
    accommodation, etc).

    The `service_id` integer column is a forward pointer to `api.Service`
    which does not yet exist (Phase D consolidation). When Service lands,
    a follow-up migration converts it to a real ForeignKey.
    """
    organization = models.ForeignKey(
        'accounts.Organization', on_delete=models.CASCADE,
        related_name='+',
    )
    service_id = models.PositiveIntegerField(
        null=True, blank=True, db_index=True,
        help_text='Will become FK to api.Service in Phase D.',
    )
    position = models.PositiveIntegerField(default=0)
    description = models.CharField(max_length=400, blank=True)
    supplier_name = models.CharField(max_length=300, blank=True)

    pax_adults = models.PositiveIntegerField(default=0)
    pax_children = models.PositiveIntegerField(default=0)
    pax_infants = models.PositiveIntegerField(default=0)

    start_at = models.DateTimeField(null=True, blank=True)
    end_at = models.DateTimeField(null=True, blank=True)

    currency = models.ForeignKey(
        Currency, null=True, blank=True,
        on_delete=models.SET_NULL, related_name='+',
    )
    cost_quantity = models.DecimalField(max_digits=12, decimal_places=2, default=1)
    cost_unit = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    cost_total = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    markup_percent = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    sell_total = models.DecimalField(max_digits=14, decimal_places=2, default=0)

    status = models.CharField(max_length=20, default='draft')
    details = models.JSONField(default=dict, blank=True,
                               help_text='Free-form per-type details not worth a column.')

    class Meta:
        abstract = True
        ordering = ['position', 'id']


class ServiceModule(TimestampedModel):
    """
    A reusable bundle of services (e.g. a standard 3-day Dubai package
    combining flight + hotel + transfer + tour). Modules are cloned into
    Trips when sold.
    """
    organization = models.ForeignKey(
        'accounts.Organization', on_delete=models.CASCADE, related_name='service_modules',
    )
    name = models.CharField(max_length=200)
    slug = models.SlugField(max_length=200, blank=True)
    description = models.TextField(blank=True)
    tags = models.JSONField(default=list, blank=True)
    is_active = models.BooleanField(default=True)
    default_markup_percent = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    currency = models.ForeignKey(
        Currency, null=True, blank=True,
        on_delete=models.SET_NULL, related_name='default_for_modules',
    )
    payload = models.JSONField(default=dict, blank=True,
                               help_text='Serialized template of services + pricing.')

    class Meta:
        ordering = ['organization', 'name']
        indexes = [models.Index(fields=['organization', 'is_active'])]


class ServiceRequest(TimestampedModel):
    """
    A per-service ask against a lead or trip ("need flight DXB->CMB for 2
    pax on 2026-05-01"). Service engines consume these and return quotes
    / line items.
    """
    STATUSES = [
        ('pending', 'Pending'),
        ('quoted', 'Quoted'),
        ('booked', 'Booked'),
        ('cancelled', 'Cancelled'),
    ]
    organization = models.ForeignKey(
        'accounts.Organization', on_delete=models.CASCADE, related_name='service_requests',
    )
    # Forward pointers (lead exists now; trip comes in Phase D)
    lead = models.ForeignKey(
        'leads.Lead', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='service_requests',
    )
    trip_id = models.PositiveIntegerField(null=True, blank=True, db_index=True,
                                          help_text='Will become FK to api.Trip in Phase D.')

    service_type = models.CharField(
        max_length=40,
        help_text='e.g. "flight", "accommodation" — keyed to service_engines/<type>/.',
    )
    title = models.CharField(max_length=300, blank=True)
    status = models.CharField(max_length=20, choices=STATUSES, default='pending')
    brief = models.TextField(blank=True,
                             help_text='Free-form ask from the requestor.')
    structured = models.JSONField(default=dict, blank=True,
                                  help_text='Parsed/structured requirements.')

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['organization', 'status']),
            models.Index(fields=['organization', 'service_type']),
        ]
