"""
Package service engine — line-item model.

Inherits the common per-service shape from `core.BaseServiceLineItem`
(abstract). Adds only the Package-specific fields below. The `service_id`
column is a forward pointer to `api.Service` and becomes a real FK in
Phase D per AGENTS.md.
"""
from django.db import models

from core.models import BaseServiceLineItem


class PackageLineItem(BaseServiceLineItem):

    package_name = models.CharField(max_length=200, blank=True)
    nights = models.PositiveIntegerField(default=0)
    highlights = models.JSONField(default=list, blank=True)

    class Meta(BaseServiceLineItem.Meta):
        verbose_name = 'Package Line Item'
        verbose_name_plural = 'Package Line Items'
