"""
Lead — a potential trip / quotation request.

A Lead is the top-of-funnel record. Once confirmed it graduates into a Trip,
but until then it holds the client's intent: destination, pax, dates, currency.
"""
from django.db import models

from core.models import TimestampedModel


class Lead(TimestampedModel):
    STATUSES = [
        ('new', 'New'),
        ('in_progress', 'In Progress'),
        ('quoted', 'Quoted'),
        ('won', 'Won'),
        ('lost', 'Lost'),
    ]

    # Scoping
    organization = models.ForeignKey(
        'accounts.Organization', on_delete=models.CASCADE, related_name='leads',
    )
    owner = models.ForeignKey(
        'accounts.User', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='owned_leads',
        help_text='Agent who owns this lead.',
    )

    # Core fields
    name = models.CharField(max_length=300)  # e.g. "Mr. Amal Prabath — DXB Trip"
    status = models.CharField(max_length=20, choices=STATUSES, default='new')

    # Client linkage (all optional — a lead can exist before a client is picked)
    client = models.ForeignKey(
        'crm.Client', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='leads',
    )
    sub_account = models.ForeignKey(
        'crm.SubClient', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='leads',
    )
    contact = models.ForeignKey(
        'crm.Requestor', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='leads',
    )

    # Destination
    country = models.CharField(max_length=120, blank=True)
    city = models.CharField(max_length=120, blank=True)

    # Trip brief
    pax = models.PositiveIntegerField(default=1)
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)

    # Commercial
    currency = models.CharField(max_length=3, default='USD')  # ISO 4217
    estimated_value = models.DecimalField(max_digits=14, decimal_places=2, null=True, blank=True)

    notes = models.TextField(blank=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['organization', 'status']),
            models.Index(fields=['organization', '-created_at']),
        ]

    def __str__(self):
        return self.name


class Traveler(TimestampedModel):
    """A single person travelling on a Lead — adult / child / infant."""

    TYPES = [
        ('adult', 'Adult'),
        ('child', 'Child'),
        ('infant', 'Infant'),
    ]
    STATUSES = [
        ('pending', 'Pending'),
        ('confirmed', 'Confirmed'),
        ('cancelled', 'Cancelled'),
    ]

    lead = models.ForeignKey(Lead, on_delete=models.CASCADE, related_name='travelers')

    first_name = models.CharField(max_length=120)
    last_name = models.CharField(max_length=120, blank=True)
    traveler_type = models.CharField(max_length=10, choices=TYPES, default='adult')
    status = models.CharField(max_length=10, choices=STATUSES, default='pending')
    # The "main" traveler is typically the lead contact / primary pax. Used by
    # the Travelers page "Mains only" filter.
    is_main = models.BooleanField(default=False)

    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=40, blank=True)

    nationality = models.CharField(max_length=80, blank=True)
    passport_number = models.CharField(max_length=40, blank=True)
    passport_expiry = models.DateField(null=True, blank=True)
    date_of_birth = models.DateField(null=True, blank=True)

    notes = models.TextField(blank=True)

    class Meta:
        ordering = ['-is_main', 'last_name', 'first_name']
        indexes = [
            models.Index(fields=['lead', 'is_main']),
        ]

    def __str__(self):
        return f'{self.first_name} {self.last_name}'.strip() or f'Traveler {self.pk}'

    @property
    def full_name(self):
        return f'{self.first_name} {self.last_name}'.strip()
