"""
Transfer service engine — line-item model.

Inherits the common per-service shape from `core.BaseServiceLineItem`
(abstract). Adds only the Transfer-specific fields below. The `service_id`
column is a forward pointer to `api.Service` and becomes a real FK in
Phase D per AGENTS.md.
"""
from django.db import models

from core.models import BaseServiceLineItem


class TransferLineItem(BaseServiceLineItem):

    from_location = models.CharField(max_length=200, blank=True)
    to_location = models.CharField(max_length=200, blank=True)
    pickup_at = models.DateTimeField(null=True, blank=True)
    vehicle_type = models.CharField(max_length=80, blank=True)
    is_roundtrip = models.BooleanField(default=False)

    class Meta(BaseServiceLineItem.Meta):
        verbose_name = 'Transfer Line Item'
        verbose_name_plural = 'Transfer Line Items'
