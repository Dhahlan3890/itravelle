"""
Insurance service engine — line-item model.

Inherits the common per-service shape from `core.BaseServiceLineItem`
(abstract). Adds only the Insurance-specific fields below. The `service_id`
column is a forward pointer to `api.Service` and becomes a real FK in
Phase D per AGENTS.md.
"""
from django.db import models

from core.models import BaseServiceLineItem


class InsuranceLineItem(BaseServiceLineItem):

    policy_type = models.CharField(max_length=80, blank=True)
    provider = models.CharField(max_length=120, blank=True)
    coverage_amount = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    policy_from = models.DateField(null=True, blank=True)
    policy_to = models.DateField(null=True, blank=True)

    class Meta(BaseServiceLineItem.Meta):
        verbose_name = 'Insurance Line Item'
        verbose_name_plural = 'Insurance Line Items'
