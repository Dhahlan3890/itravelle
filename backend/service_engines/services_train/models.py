"""
Train service engine — line-item model.

Inherits the common per-service shape from `core.BaseServiceLineItem`
(abstract). Adds only the Train-specific fields below. The `service_id`
column is a forward pointer to `api.Service` and becomes a real FK in
Phase D per AGENTS.md.
"""
from django.db import models

from core.models import BaseServiceLineItem


class TrainLineItem(BaseServiceLineItem):

    origin_station = models.CharField(max_length=200, blank=True)
    destination_station = models.CharField(max_length=200, blank=True)
    departure_at = models.DateTimeField(null=True, blank=True)
    arrival_at = models.DateTimeField(null=True, blank=True)
    operator = models.CharField(max_length=120, blank=True)
    train_number = models.CharField(max_length=40, blank=True)
    seat_class = models.CharField(max_length=40, blank=True)

    class Meta(BaseServiceLineItem.Meta):
        verbose_name = 'Train Line Item'
        verbose_name_plural = 'Train Line Items'
