"""
Activity service engine — line-item model.

Inherits the common per-service shape from `core.BaseServiceLineItem`
(abstract). Adds only the Activity-specific fields below. The `service_id`
column is a forward pointer to `api.Service` and becomes a real FK in
Phase D per AGENTS.md.
"""
from django.db import models

from core.models import BaseServiceLineItem


class ActivityLineItem(BaseServiceLineItem):

    activity_name = models.CharField(max_length=200, blank=True)
    starts_at = models.DateTimeField(null=True, blank=True)
    duration_hours = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    location = models.CharField(max_length=200, blank=True)
    difficulty = models.CharField(max_length=40, blank=True)

    class Meta(BaseServiceLineItem.Meta):
        verbose_name = 'Activity Line Item'
        verbose_name_plural = 'Activity Line Items'
