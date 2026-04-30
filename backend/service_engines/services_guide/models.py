"""
Guide service engine — line-item model.

Inherits the common per-service shape from `core.BaseServiceLineItem`
(abstract). Adds only the Guide-specific fields below. The `service_id`
column is a forward pointer to `api.Service` and becomes a real FK in
Phase D per AGENTS.md.
"""
from django.db import models

from core.models import BaseServiceLineItem


class GuideLineItem(BaseServiceLineItem):

    guide_name = models.CharField(max_length=200, blank=True)
    language = models.CharField(max_length=40, blank=True)
    starts_at = models.DateTimeField(null=True, blank=True)
    ends_at = models.DateTimeField(null=True, blank=True)
    is_licensed = models.BooleanField(default=True)

    class Meta(BaseServiceLineItem.Meta):
        verbose_name = 'Guide Line Item'
        verbose_name_plural = 'Guide Line Items'
