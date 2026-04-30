"""
Finance reports — P&L, statements, running balances.

Thin wrappers around LedgerEntry aggregations. More sophisticated reports
(period close, cashflow, aged receivables) land here as the product grows.
"""
from __future__ import annotations

from decimal import Decimal

from django.db.models import Sum

from finance.models import LedgerEntry, Invoice, Payment, PaymentAllocation


def running_balance(*, organization, client_id: int | None = None) -> Decimal:
    """Net receivable balance for a client (invoiced - paid)."""
    invoices = Invoice.objects.filter(
        organization=organization, status__in=['sent', 'partial', 'paid'],
    )
    if client_id:
        invoices = invoices.filter(client_id=client_id)
    total_invoiced = invoices.aggregate(s=Sum('total'))['s'] or Decimal('0')

    allocations = PaymentAllocation.objects.filter(
        invoice__organization=organization,
    )
    if client_id:
        allocations = allocations.filter(invoice__client_id=client_id)
    total_paid = allocations.aggregate(s=Sum('amount'))['s'] or Decimal('0')

    return total_invoiced - total_paid


def profit_loss(*, organization, date_from=None, date_to=None) -> dict:
    """Simple P&L from ledger entries grouped by account_code."""
    qs = LedgerEntry.objects.filter(organization=organization, reversed=False)
    if date_from:
        qs = qs.filter(entry_date__gte=date_from)
    if date_to:
        qs = qs.filter(entry_date__lte=date_to)

    rows = (
        qs.values('account_code', 'account_name')
        .annotate(debit=Sum('debit'), credit=Sum('credit'))
        .order_by('account_code')
    )

    revenue = Decimal('0')
    expense = Decimal('0')
    for r in rows:
        code = r['account_code']
        net = (r['credit'] or Decimal('0')) - (r['debit'] or Decimal('0'))
        if code.startswith('4'):   # 4xxx = revenue (accounting convention)
            revenue += net
        elif code.startswith('5') or code.startswith('6'):  # 5xxx/6xxx = expense
            expense -= net

    return {
        'revenue': revenue,
        'expense': expense,
        'net_profit': revenue - expense,
        'rows': list(rows),
    }


def client_statement(*, organization, client_id: int, date_from=None, date_to=None) -> dict:
    """Statement-of-account for one client: invoices, payments, balance."""
    invoice_qs = Invoice.objects.filter(
        organization=organization, client_id=client_id,
    ).exclude(status='void')
    if date_from:
        invoice_qs = invoice_qs.filter(issue_date__gte=date_from)
    if date_to:
        invoice_qs = invoice_qs.filter(issue_date__lte=date_to)

    payment_qs = Payment.objects.filter(
        organization=organization, client_id=client_id, direction='in',
    ).exclude(status='void')
    if date_from:
        payment_qs = payment_qs.filter(received_at__gte=date_from)
    if date_to:
        payment_qs = payment_qs.filter(received_at__lte=date_to)

    return {
        'invoices': list(invoice_qs.values(
            'id', 'number', 'issue_date', 'due_date', 'total', 'status',
        )),
        'payments': list(payment_qs.values(
            'id', 'received_at', 'amount', 'method', 'reference',
        )),
        'balance': running_balance(organization=organization, client_id=client_id),
    }
