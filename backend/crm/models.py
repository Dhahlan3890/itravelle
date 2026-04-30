"""
CRM — the agency's own customers. A Client belongs to an agency Organization.

Hierarchy:
  Client (corporate or individual)
    └─ SubClient (e.g. 'Marketing Dept', 'Asia Office')   [optional]
        └─ Requestor (M2M) — the person(s) who actually ask for trips

A Requestor can belong to multiple Clients/SubClients (same person may raise
trips for multiple divisions or even multiple companies).
"""
from django.db import models

from core.models import TimestampedModel, Currency


class Client(TimestampedModel):
    """A customer of an agency (a travel-company, corporate account, or individual)."""
    CLIENT_TYPES = [
        ('corporate', 'Corporate'),
        ('individual', 'Individual'),
        ('government', 'Government'),
        ('travel_agent', 'Travel Agent (wholesaler)'),
        ('agency', 'Agency'),
        ('pharma', 'Pharma'),
        ('nutrition', 'Nutrition'),
        ('other', 'Other'),
    ]
    STATUSES = [
        ('active', 'Active'),
        ('prospect', 'Prospect'),
        ('inactive', 'Inactive'),
        ('blocked', 'Blocked'),
    ]

    # Scoped to the agency that owns this client record
    organization = models.ForeignKey(
        'accounts.Organization', on_delete=models.CASCADE, related_name='clients',
    )
    owner = models.ForeignKey(
        'accounts.User', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='owned_clients',
        help_text='Account manager / primary owner at the agency.',
    )

    # Identity
    name = models.CharField(max_length=300)
    client_type = models.CharField(max_length=20, choices=CLIENT_TYPES, default='corporate')
    code = models.CharField(max_length=40, blank=True, db_index=True)  # internal code / account no
    status = models.CharField(max_length=20, choices=STATUSES, default='active')

    # Financial defaults (cascade root)
    currency = models.ForeignKey(
        Currency, null=True, blank=True, on_delete=models.SET_NULL,
        related_name='default_for_clients',
        help_text='Default billing currency for this client.',
    )
    default_markup_percent = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    credit_limit = models.DecimalField(max_digits=14, decimal_places=2, null=True, blank=True)
    payment_terms_days = models.PositiveIntegerField(default=0)

    # Contact
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=50, blank=True)
    website = models.URLField(blank=True)
    address = models.TextField(blank=True)
    country = models.CharField(max_length=120, blank=True)
    country_code = models.CharField(max_length=2, blank=True)

    # Free-form
    tags = models.JSONField(default=list, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ['name']
        indexes = [
            models.Index(fields=['organization', 'status']),
            models.Index(fields=['code']),
        ]
        constraints = [
            models.UniqueConstraint(fields=['organization', 'code'],
                                    condition=~models.Q(code=''),
                                    name='unique_client_code_per_org'),
        ]

    def __str__(self):
        return self.name


class SubClient(TimestampedModel):
    """Sub-account under a Client. Inherits currency/markup if not overridden."""
    client = models.ForeignKey(Client, on_delete=models.CASCADE, related_name='sub_clients')

    name = models.CharField(max_length=300)
    code = models.CharField(max_length=40, blank=True)
    is_active = models.BooleanField(default=True)

    currency = models.ForeignKey(
        Currency, null=True, blank=True, on_delete=models.SET_NULL,
        related_name='default_for_sub_clients',
    )
    default_markup_percent = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)

    # Contact
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=50, blank=True)
    address = models.TextField(blank=True)

    notes = models.TextField(blank=True)

    class Meta:
        ordering = ['client', 'name']
        indexes = [models.Index(fields=['client', 'is_active'])]

    def __str__(self):
        return f'{self.client.name} / {self.name}'

    @property
    def resolved_currency(self):
        return self.currency or self.client.currency

    @property
    def resolved_markup(self):
        if self.default_markup_percent is not None:
            return self.default_markup_percent
        return self.client.default_markup_percent


class Requestor(TimestampedModel):
    """
    Individual contact who requests trips.
    M2M to Client and SubClient — one person can be the requestor for many accounts.
    """
    # Identity
    first_name = models.CharField(max_length=120)
    last_name = models.CharField(max_length=120, blank=True)
    email = models.EmailField(blank=True, db_index=True)
    phone = models.CharField(max_length=50, blank=True)
    title = models.CharField(max_length=120, blank=True)  # Mr/Ms/Dr/...
    job_title = models.CharField(max_length=200, blank=True)

    # Preferences stored as JSON (meal, seat, frequent-flyer numbers, etc.)
    preferences = models.JSONField(default=dict, blank=True)

    # Scope — which agency organization owns this contact record
    organization = models.ForeignKey(
        'accounts.Organization', on_delete=models.CASCADE, related_name='requestors',
    )

    clients = models.ManyToManyField(Client, related_name='requestors', blank=True)
    sub_clients = models.ManyToManyField(SubClient, related_name='requestors', blank=True)

    is_active = models.BooleanField(default=True)
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ['last_name', 'first_name']
        indexes = [
            models.Index(fields=['organization', 'is_active']),
            models.Index(fields=['email']),
        ]

    def __str__(self):
        full = f'{self.first_name} {self.last_name}'.strip()
        return full or self.email or f'Requestor #{self.pk}'

    @property
    def full_name(self):
        return f'{self.first_name} {self.last_name}'.strip()
