"""
Restaurant service engine — line-item model.

Inherits the common per-service shape from `core.BaseServiceLineItem`
(abstract). Adds only the Restaurant-specific fields below. The `service_id`
column is a forward pointer to `api.Service` and becomes a real FK in
Phase D per AGENTS.md.
"""
from django.db import models

from core.models import BaseServiceLineItem


class RestaurantLineItem(BaseServiceLineItem):

    restaurant_name = models.CharField(max_length=200, blank=True)
    cuisine = models.CharField(max_length=80, blank=True)
    reservation_at = models.DateTimeField(null=True, blank=True)
    party_size = models.PositiveIntegerField(default=1)
    meal = models.CharField(max_length=40, blank=True, help_text='breakfast/lunch/dinner')

    class Meta(BaseServiceLineItem.Meta):
        verbose_name = 'Restaurant Line Item'
        verbose_name_plural = 'Restaurant Line Items'
