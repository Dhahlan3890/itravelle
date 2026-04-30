"""
Cruise service engine — line-item model.

Inherits the common per-service shape from `core.BaseServiceLineItem`
(abstract). Adds only the Cruise-specific fields below. The `service_id`
column is a forward pointer to `api.Service` and becomes a real FK in
Phase D per AGENTS.md.
"""
from django.db import models

from core.models import BaseServiceLineItem


class CruiseLineItem(BaseServiceLineItem):

    ship_name = models.CharField(max_length=200, blank=True)
    cabin_category = models.CharField(max_length=80, blank=True)
    boarding_at = models.DateTimeField(null=True, blank=True)
    disembark_at = models.DateTimeField(null=True, blank=True)
    ports_of_call = models.JSONField(default=list, blank=True)

    class Meta(BaseServiceLineItem.Meta):
        verbose_name = 'Cruise Line Item'
        verbose_name_plural = 'Cruise Line Items'
