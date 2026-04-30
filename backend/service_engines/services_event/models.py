"""
Event service engine — line-item model.

Inherits the common per-service shape from `core.BaseServiceLineItem`
(abstract). Adds only the Event-specific fields below. The `service_id`
column is a forward pointer to `api.Service` and becomes a real FK in
Phase D per AGENTS.md.
"""
from django.db import models

from core.models import BaseServiceLineItem


class EventLineItem(BaseServiceLineItem):

    event_name = models.CharField(max_length=300, blank=True)
    venue = models.CharField(max_length=300, blank=True)
    starts_at = models.DateTimeField(null=True, blank=True)
    ends_at = models.DateTimeField(null=True, blank=True)
    ticket_category = models.CharField(max_length=80, blank=True)

    class Meta(BaseServiceLineItem.Meta):
        verbose_name = 'Event Line Item'
        verbose_name_plural = 'Event Line Items'
