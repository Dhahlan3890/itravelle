"""
Tour service engine — line-item model.

Inherits the common per-service shape from `core.BaseServiceLineItem`
(abstract). Adds only the Tour-specific fields below. The `service_id`
column is a forward pointer to `api.Service` and becomes a real FK in
Phase D per AGENTS.md.
"""
from django.db import models

from core.models import BaseServiceLineItem


class TourLineItem(BaseServiceLineItem):

    tour_name = models.CharField(max_length=200, blank=True)
    meeting_point = models.CharField(max_length=200, blank=True)
    duration_hours = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    language = models.CharField(max_length=40, blank=True)
    is_private = models.BooleanField(default=False)

    class Meta(BaseServiceLineItem.Meta):
        verbose_name = 'Tour Line Item'
        verbose_name_plural = 'Tour Line Items'
