from decimal import Decimal
from django.db import models
from django.conf import settings

from core.models import TimestampedModel, Currency


# ---------------------------------------------------------------------------
# Trip — the top-level quotation container
# ---------------------------------------------------------------------------

class Trip(TimestampedModel):
    """
    A Trip is a single quotation / itinerary.
    It belongs to an organization (agency) and optionally references a client org.
    """
    STATUSES = [
        ('draft', 'Draft'),
        ('quoted', 'Quoted'),
        ('confirmed', 'Confirmed'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
        ('lost', 'Lost'),
    ]

    # Ownership
    organization = models.ForeignKey(
        'accounts.Organization', on_delete=models.CASCADE, related_name='trips',
    )
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True,
        on_delete=models.SET_NULL, related_name='owned_trips',
    )

    # Legacy pointer (Phase 2). Still here for backward compat with existing data.
    client_org = models.ForeignKey(
        'accounts.Organization', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='client_trips',
    )

    # Phase 4 — proper CRM links
    client = models.ForeignKey(
        'crm.Client', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='trips',
    )
    sub_client = models.ForeignKey(
        'crm.SubClient', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='trips',
    )
    requestor = models.ForeignKey(
        'crm.Requestor', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='trips',
    )

    # Identification
    reference = models.CharField(max_length=40, blank=True, db_index=True)  # e.g. ITR-2026-0042
    name = models.CharField(max_length=300)
    description = models.TextField(blank=True)

    # Travel window
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)
    pax_adults = models.PositiveIntegerField(default=1)
    pax_children = models.PositiveIntegerField(default=0)
    pax_infants = models.PositiveIntegerField(default=0)

    # Destinations (simple list of strings for now; Phase 4+ may link to structured geo)
    destinations = models.JSONField(default=list, blank=True)

    # Pricing
    currency = models.ForeignKey(Currency, null=True, blank=True, on_delete=models.SET_NULL)
    total_cost = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0'))  # cost to agency
    total_sell = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0'))  # sell to client
    markup_percent = models.DecimalField(max_digits=6, decimal_places=2, default=Decimal('0'))

    # Lifecycle
    status = models.CharField(max_length=20, choices=STATUSES, default='draft')

    # Free-form tags + metadata for flexibility
    tags = models.JSONField(default=list, blank=True)
    metadata = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['organization', 'status']),
            models.Index(fields=['client_org']),
            models.Index(fields=['start_date']),
        ]

    def __str__(self):
        return f'{self.reference or self.pk} — {self.name}'

    @property
    def nights(self):
        if self.start_date and self.end_date:
            return max((self.end_date - self.start_date).days, 0)
        return 0

    @property
    def pax_total(self):
        return self.pax_adults + self.pax_children + self.pax_infants

    @property
    def resolved_currency(self):
        """Walk the cascade: Trip → SubClient → Client. Returns Currency or None."""
        if self.currency_id:
            return self.currency
        if self.sub_client_id:
            return self.sub_client.resolved_currency
        if self.client_id:
            return self.client.currency
        return None

    @property
    def resolved_markup(self):
        """Walk the cascade for markup percent: Trip → SubClient → Client."""
        if self.markup_percent and self.markup_percent != 0:
            return self.markup_percent
        if self.sub_client_id:
            return self.sub_client.resolved_markup or 0
        if self.client_id:
            return self.client.default_markup_percent or 0
        return 0

    def recalc_totals(self):
        """Sum all non-cancelled services into the trip totals."""
        agg = self.services.exclude(status='cancelled').aggregate(
            c=models.Sum('cost_total'),
            s=models.Sum('sell_total'),
        )
        self.total_cost = agg['c'] or Decimal('0')
        self.total_sell = agg['s'] or Decimal('0')
        if self.total_cost > 0:
            self.markup_percent = ((self.total_sell - self.total_cost) / self.total_cost) * Decimal('100')
        else:
            self.markup_percent = Decimal('0')
        self.save(update_fields=['total_cost', 'total_sell', 'markup_percent', 'updated_at'])


# ---------------------------------------------------------------------------
# Service — polymorphic via `service_type` + JSON `details` / `legs`
# ---------------------------------------------------------------------------

class Service(TimestampedModel):
    """
    A single line of a Trip. Flights, hotels, transfers, activities, etc. live
    in the same table — their type-specific shape goes into `details` / `legs` JSON.

    Layers:
      - L1 = AI-sourced from SerpApi (editable, marked ai_generated=True)
      - L2 = Amadeus live inventory (planned)
      - L3 = Manual entry, optionally parsed from free text via Gemini
    """
    SERVICE_TYPES = [
        ('flight', 'Flight'),
        ('hotel', 'Hotel'),
        ('transfer', 'Transfer'),
        ('activity', 'Activity / Tour'),
        ('visa', 'Visa'),
        ('insurance', 'Insurance'),
        ('train', 'Train'),
        ('cruise', 'Cruise'),
        ('car_rental', 'Car Rental'),
        ('other', 'Other'),
    ]
    LAYERS = [('l1_ai', 'L1 AI Search'), ('l2_live', 'L2 Live Inventory'), ('l3_manual', 'L3 Manual')]
    STATUSES = [
        ('draft', 'Draft'),
        ('quoted', 'Quoted'),
        ('confirmed', 'Confirmed'),
        ('cancelled', 'Cancelled'),
    ]

    trip = models.ForeignKey(Trip, on_delete=models.CASCADE, related_name='services')
    service_type = models.CharField(max_length=20, choices=SERVICE_TYPES)
    layer = models.CharField(max_length=10, choices=LAYERS, default='l3_manual')

    # Display
    title = models.CharField(max_length=300)
    description = models.TextField(blank=True)
    supplier_name = models.CharField(max_length=200, blank=True)

    # Type-specific structured data
    # flight.legs  = [{from:'CMB',to:'DXB',depart:'2026-06-01T08:00',arrive:...,flight_no:'EK650',cabin:'economy'}, ...]
    # hotel.details = {hotel_name, city, check_in, check_out, room_type, meal_plan, nights, board}
    # transfer.details = {pickup, dropoff, vehicle, pax, pickup_time}
    # activity.details = {name, location, date, duration_hours, inclusions:[]}
    details = models.JSONField(default=dict, blank=True)
    legs = models.JSONField(default=list, blank=True)  # convenience shortcut for flight multi-leg

    # Dates (denormalized for filtering / timeline views)
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)

    # Pax
    pax_adults = models.PositiveIntegerField(default=0)
    pax_children = models.PositiveIntegerField(default=0)
    pax_infants = models.PositiveIntegerField(default=0)

    # Pricing
    currency = models.ForeignKey(Currency, null=True, blank=True, on_delete=models.SET_NULL)
    cost_unit = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0'))
    cost_quantity = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('1'))
    cost_total = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0'))
    markup_percent = models.DecimalField(max_digits=6, decimal_places=2, default=Decimal('0'))
    sell_total = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0'))
    exchange_rate = models.DecimalField(max_digits=18, decimal_places=8, null=True, blank=True)

    # Source tracking
    ai_generated = models.BooleanField(default=False)
    source = models.CharField(max_length=40, blank=True)  # 'serpapi', 'amadeus', 'manual', 'gemini'
    source_ref = models.CharField(max_length=200, blank=True)  # external id from provider
    raw_response = models.JSONField(default=dict, blank=True)  # store provider payload for audit

    # Sort order within trip
    position = models.PositiveIntegerField(default=0)

    # Lifecycle
    status = models.CharField(max_length=20, choices=STATUSES, default='draft')

    notes = models.TextField(blank=True)

    class Meta:
        ordering = ['trip', 'position', 'start_date']
        indexes = [
            models.Index(fields=['trip', 'service_type']),
            models.Index(fields=['service_type', 'status']),
        ]

    def __str__(self):
        return f'[{self.service_type}] {self.title} (trip #{self.trip_id})'

    @property
    def resolved_currency(self):
        """Service → Trip → SubClient → Client cascade."""
        if self.currency_id:
            return self.currency
        if self.trip_id:
            return self.trip.resolved_currency
        return None

    def recalc_pricing(self):
        """cost_total = cost_unit * cost_quantity; sell_total derived from markup."""
        self.cost_total = (self.cost_unit or Decimal('0')) * (self.cost_quantity or Decimal('1'))
        markup = (self.markup_percent or Decimal('0')) / Decimal('100')
        self.sell_total = self.cost_total * (Decimal('1') + markup)

    def save(self, *args, **kwargs):
        self.recalc_pricing()
        super().save(*args, **kwargs)


# ---------------------------------------------------------------------------
# ManualQuote — L3 free-text parsing flow
# ---------------------------------------------------------------------------

class ManualQuote(TimestampedModel):
    """
    Captures free-text quote emails/messages. Operator pastes raw text;
    backend (Phase 3) sends it to Gemini to produce structured services,
    which are then attached to a Trip.
    """
    STATUSES = [
        ('pending', 'Pending Parse'),
        ('parsing', 'Parsing'),
        ('parsed', 'Parsed'),
        ('failed', 'Parse Failed'),
        ('imported', 'Imported to Trip'),
    ]

    trip = models.ForeignKey(Trip, null=True, blank=True, on_delete=models.SET_NULL, related_name='manual_quotes')
    organization = models.ForeignKey('accounts.Organization', on_delete=models.CASCADE, related_name='manual_quotes')
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True,
        on_delete=models.SET_NULL, related_name='manual_quotes',
    )

    # Free text the operator pasted
    raw_input = models.TextField()

    # What Gemini gave back
    parsed_json = models.JSONField(default=dict, blank=True)
    parse_error = models.TextField(blank=True)
    prompt_key = models.CharField(max_length=80, blank=True)  # which core.Prompt was used
    prompt_version = models.PositiveIntegerField(null=True, blank=True)

    status = models.CharField(max_length=20, choices=STATUSES, default='pending')

    # When imported, which services were created
    imported_service_ids = models.JSONField(default=list, blank=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [models.Index(fields=['organization', 'status'])]

    def __str__(self):
        return f'ManualQuote #{self.pk} ({self.status})'


# ---------------------------------------------------------------------------
# Hotel — per-organization hotel directory used by accommodation services
# ---------------------------------------------------------------------------

class Hotel(TimestampedModel):
    organization = models.ForeignKey(
        'accounts.Organization', on_delete=models.CASCADE, related_name='hotels',
    )
    name = models.CharField(max_length=200)
    chain = models.CharField(max_length=120, blank=True)
    stars = models.PositiveSmallIntegerField(null=True, blank=True)
    city = models.CharField(max_length=120, blank=True)
    default_currency = models.ForeignKey(
        Currency, null=True, blank=True, on_delete=models.SET_NULL, related_name='hotels',
    )
    phone = models.CharField(max_length=40, blank=True)
    email = models.EmailField(blank=True)
    address = models.TextField(blank=True)
    notes = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['name']
        indexes = [models.Index(fields=['organization', 'is_active'])]

    def __str__(self):
        return self.name


# ---------------------------------------------------------------------------
# Supplier — per-organization payee directory linked to services / payables
# ---------------------------------------------------------------------------

class Supplier(TimestampedModel):
    TYPES = [
        ('hotel', 'Hotel'),
        ('dmc', 'DMC'),
        ('airline', 'Airline'),
        ('transport', 'Transport'),
        ('activity', 'Activity / Tour'),
        ('restaurant', 'Restaurant'),
        ('insurance', 'Insurance'),
        ('visa', 'Visa'),
        ('other', 'Other'),
    ]

    organization = models.ForeignKey(
        'accounts.Organization', on_delete=models.CASCADE, related_name='suppliers',
    )
    name = models.CharField(max_length=200)
    type = models.CharField(max_length=20, choices=TYPES, default='other')
    default_currency = models.ForeignKey(
        Currency, null=True, blank=True, on_delete=models.SET_NULL, related_name='suppliers',
    )
    credit_terms_days = models.PositiveIntegerField(null=True, blank=True)
    tax_id = models.CharField(max_length=80, blank=True)
    contact_name = models.CharField(max_length=120, blank=True)
    contact_phone = models.CharField(max_length=40, blank=True)
    contact_email = models.EmailField(blank=True)
    payment_terms_note = models.CharField(max_length=255, blank=True)
    address = models.TextField(blank=True)
    bank_details = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['name']
        indexes = [models.Index(fields=['organization', 'type', 'is_active'])]

    def __str__(self):
        return self.name


# ---------------------------------------------------------------------------
# Re-exports — canonical import surface per AGENTS.md.
#
# Physical models still live in crm/, leads/, power/ (and keep their existing
# app_label + db_table, so no migrations run). New code should import from
# api.models so call sites don't care where each model physically lives.
# ---------------------------------------------------------------------------

from crm.models import Client, SubClient, Requestor  # noqa: E402, F401
from leads.models import Lead  # noqa: E402, F401
from power.models import (  # noqa: E402, F401
    CustomFieldDefinition,
    CustomFieldValue,
    Attachment,
    SavedView,
)
