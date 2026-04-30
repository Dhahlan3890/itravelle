"""
Ferry service engine — line-item model.

Inherits the common per-service shape from `core.BaseServiceLineItem`
(abstract). Adds only the Ferry-specific fields below. The `service_id`
column is a forward pointer to `api.Service` and becomes a real FK in
Phase D per AGENTS.md.
"""
from django.db import models

from core.models import BaseServiceLineItem


class FerryLineItem(BaseServiceLineItem):

    origin_port = models.CharField(max_length=200, blank=True)
    destination_port = models.CharField(max_length=200, blank=True)
    departure_at = models.DateTimeField(null=True, blank=True)
    arrival_at = models.DateTimeField(null=True, blank=True)
    vessel_name = models.CharField(max_length=200, blank=True)
    with_vehicle = models.BooleanField(default=False)

    class Meta(BaseServiceLineItem.Meta):
        verbose_name = 'Ferry Line Item'
        verbose_name_plural = 'Ferry Line Items'
