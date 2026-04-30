"""
Visa service engine — line-item model.

Inherits the common per-service shape from `core.BaseServiceLineItem`
(abstract). Adds only the Visa-specific fields below. The `service_id`
column is a forward pointer to `api.Service` and becomes a real FK in
Phase D per AGENTS.md.
"""
from django.db import models

from core.models import BaseServiceLineItem


class VisaLineItem(BaseServiceLineItem):

    country = models.CharField(max_length=120, blank=True)
    visa_type = models.CharField(max_length=80, blank=True)
    processing_days = models.PositiveIntegerField(default=0)
    entries = models.CharField(max_length=20, blank=True, help_text='single/multi/double')
    validity_days = models.PositiveIntegerField(default=0)

    class Meta(BaseServiceLineItem.Meta):
        verbose_name = 'Visa Line Item'
        verbose_name_plural = 'Visa Line Items'
