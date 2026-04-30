"""
Flight service engine — line-item model.

Inherits the common per-service shape from `core.BaseServiceLineItem`
(abstract). Adds only the Flight-specific fields below. The `service_id`
column is a forward pointer to `api.Service` and becomes a real FK in
Phase D per AGENTS.md.
"""
from django.db import models

from core.models import BaseServiceLineItem


class FlightLineItem(BaseServiceLineItem):

    origin_iata = models.CharField(max_length=3, blank=True)
    destination_iata = models.CharField(max_length=3, blank=True)
    departure_at = models.DateTimeField(null=True, blank=True)
    arrival_at = models.DateTimeField(null=True, blank=True)
    airline = models.CharField(max_length=120, blank=True)
    flight_number = models.CharField(max_length=20, blank=True)
    cabin_class = models.CharField(max_length=40, blank=True)
    baggage_allowance = models.CharField(max_length=80, blank=True)
    fare_basis = models.CharField(max_length=40, blank=True)

    class Meta(BaseServiceLineItem.Meta):
        verbose_name = 'Flight Line Item'
        verbose_name_plural = 'Flight Line Items'
