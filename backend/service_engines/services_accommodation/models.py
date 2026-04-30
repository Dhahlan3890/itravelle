"""
Accommodation service engine — line-item model.

Inherits the common per-service shape from `core.BaseServiceLineItem`
(abstract). Adds only the Accommodation-specific fields below. The `service_id`
column is a forward pointer to `api.Service` and becomes a real FK in
Phase D per AGENTS.md.
"""
from django.db import models

from core.models import BaseServiceLineItem


class AccommodationLineItem(BaseServiceLineItem):

    hotel_name = models.CharField(max_length=300, blank=True)
    room_type = models.CharField(max_length=120, blank=True)
    board_basis = models.CharField(max_length=40, blank=True, help_text='RO/BB/HB/FB/AI')
    check_in = models.DateField(null=True, blank=True)
    check_out = models.DateField(null=True, blank=True)
    nights = models.PositiveIntegerField(default=0)
    rooms = models.PositiveIntegerField(default=1)

    class Meta(BaseServiceLineItem.Meta):
        verbose_name = 'Accommodation Line Item'
        verbose_name_plural = 'Accommodation Line Items'
