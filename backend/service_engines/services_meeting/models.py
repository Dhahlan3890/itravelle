"""
Meeting (MICE) service engine — line-item model.

Inherits the common per-service shape from `core.BaseServiceLineItem`
(abstract). Adds only the Meeting (MICE)-specific fields below. The `service_id`
column is a forward pointer to `api.Service` and becomes a real FK in
Phase D per AGENTS.md.
"""
from django.db import models

from core.models import BaseServiceLineItem


class MeetingLineItem(BaseServiceLineItem):

    meeting_type = models.CharField(max_length=80, blank=True)
    venue = models.CharField(max_length=300, blank=True)
    starts_at = models.DateTimeField(null=True, blank=True)
    ends_at = models.DateTimeField(null=True, blank=True)
    attendees = models.PositiveIntegerField(default=0)
    setup = models.CharField(max_length=80, blank=True, help_text='theatre/classroom/boardroom/u-shape')

    class Meta(BaseServiceLineItem.Meta):
        verbose_name = 'Meeting (MICE) Line Item'
        verbose_name_plural = 'Meeting (MICE) Line Items'
