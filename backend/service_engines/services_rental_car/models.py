"""
Rental Car service engine — line-item model.

Inherits the common per-service shape from `core.BaseServiceLineItem`
(abstract). Adds only the Rental Car-specific fields below. The `service_id`
column is a forward pointer to `api.Service` and becomes a real FK in
Phase D per AGENTS.md.
"""
from django.db import models

from core.models import BaseServiceLineItem


class RentalCarLineItem(BaseServiceLineItem):

    pickup_location = models.CharField(max_length=200, blank=True)
    dropoff_location = models.CharField(max_length=200, blank=True)
    pickup_at = models.DateTimeField(null=True, blank=True)
    dropoff_at = models.DateTimeField(null=True, blank=True)
    vehicle_class = models.CharField(max_length=80, blank=True)
    insurance_included = models.BooleanField(default=False)

    class Meta(BaseServiceLineItem.Meta):
        verbose_name = 'Rental Car Line Item'
        verbose_name_plural = 'Rental Car Line Items'
