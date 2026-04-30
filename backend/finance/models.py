"""
Finance — invoices, payments, bank accounts, and a double-entry ledger.

Per AGENTS.md, every financial mutation should post through
`finance/services/journal.py` so ledger entries stay balanced and
reversible via `reverse_batch`.
"""
from decimal import Decimal

from django.db import models

from core.models import TimestampedModel


# ---------------------------------------------------------------------------
# Invoices
# ---------------------------------------------------------------------------

class Invoice(TimestampedModel):
    TYPES = [
        ('proforma', 'Proforma'),
        ('tax', 'Tax Invoice'),
        ('credit', 'Credit Note'),
    ]
    STATUSES = [
        ('draft', 'Draft'),
        ('sent', 'Sent'),
        ('partial', 'Partially Paid'),
        ('paid', 'Paid'),
        ('void', 'Void'),
    ]

    organization = models.ForeignKey(
        'accounts.Organization', on_delete=models.CASCADE, related_name='invoices',
    )
    # Customer side
    client = models.ForeignKey(
        'crm.Client', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='invoices',
    )
    sub_account = models.ForeignKey(
        'crm.SubClient', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='invoices',
    )
    # Optional lead anchor (standalone invoices are allowed)
    lead = models.ForeignKey(
        'leads.Lead', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='invoices',
    )

    invoice_type = models.CharField(max_length=16, choices=TYPES, default='proforma')
    number = models.CharField(max_length=40, db_index=True, blank=True)
    status = models.CharField(max_length=16, choices=STATUSES, default='draft')

    issue_date = models.DateField()
    due_date = models.DateField(null=True, blank=True)

    currency = models.ForeignKey(
        'core.Currency', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='invoices',
    )
    subtotal = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0'))
    tax_total = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0'))
    total = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0'))

    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(
        'accounts.User', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='created_invoices',
    )

    class Meta:
        ordering = ['-issue_date', '-id']
        indexes = [
            models.Index(fields=['organization', 'status']),
            models.Index(fields=['organization', '-issue_date']),
            models.Index(fields=['organization', 'client']),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=['organization', 'number'],
                condition=~models.Q(number=''),
                name='unique_invoice_number_per_org',
            ),
        ]

    def __str__(self):
        return f'{self.get_invoice_type_display()} {self.number or f"#{self.pk}"}'

    @property
    def amount_paid(self) -> Decimal:
        from django.db.models import Sum
        agg = self.allocations.aggregate(s=Sum('amount'))
        return agg['s'] or Decimal('0')

    @property
    def balance_due(self) -> Decimal:
        return (self.total or Decimal('0')) - self.amount_paid


class InvoiceLineItem(TimestampedModel):
    invoice = models.ForeignKey(Invoice, on_delete=models.CASCADE, related_name='line_items')
    position = models.PositiveIntegerField(default=0)
    description = models.CharField(max_length=400)
    quantity = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('1'))
    unit_price = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0'))
    tax_rate = models.DecimalField(max_digits=6, decimal_places=2, default=Decimal('0'),
                                   help_text='Percentage, e.g. 5.00 for 5%')
    line_total = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0'))

    class Meta:
        ordering = ['invoice', 'position', 'id']


# ---------------------------------------------------------------------------
# Payments & allocations
# ---------------------------------------------------------------------------

class BankAccount(TimestampedModel):
    organization = models.ForeignKey(
        'accounts.Organization', on_delete=models.CASCADE, related_name='bank_accounts',
    )
    name = models.CharField(max_length=200)
    bank_name = models.CharField(max_length=200, blank=True)
    account_number = models.CharField(max_length=80, blank=True)
    currency = models.ForeignKey(
        'core.Currency', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='bank_accounts',
    )
    opening_balance = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0'))
    is_active = models.BooleanField(default=True)
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ['organization', 'name']

    def __str__(self):
        return self.name


class Payment(TimestampedModel):
    """Payment received (receivable) or paid out (payable), per direction."""
    DIRECTIONS = [
        ('in', 'Payment In (from client)'),
        ('out', 'Payment Out (to supplier)'),
    ]
    METHODS = [
        ('bank', 'Bank Transfer'),
        ('cash', 'Cash'),
        ('card', 'Card'),
        ('cheque', 'Cheque'),
        ('online', 'Online'),
        ('other', 'Other'),
    ]
    STATUSES = [
        ('pending', 'Pending'),
        ('cleared', 'Cleared'),
        ('bounced', 'Bounced'),
        ('void', 'Void'),
    ]

    organization = models.ForeignKey(
        'accounts.Organization', on_delete=models.CASCADE, related_name='payments',
    )
    direction = models.CharField(max_length=4, choices=DIRECTIONS, default='in')
    # Counterparty — either client OR supplier depending on direction
    client = models.ForeignKey(
        'crm.Client', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='payments',
    )
    supplier_name = models.CharField(max_length=300, blank=True,
                                     help_text='Free-text supplier until Supplier model exists.')

    currency = models.ForeignKey(
        'core.Currency', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='payments',
    )
    amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0'))
    method = models.CharField(max_length=16, choices=METHODS, default='bank')
    status = models.CharField(max_length=16, choices=STATUSES, default='cleared')
    reference = models.CharField(max_length=120, blank=True)
    received_at = models.DateField()

    bank_account = models.ForeignKey(
        BankAccount, null=True, blank=True,
        on_delete=models.SET_NULL, related_name='payments',
    )
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(
        'accounts.User', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='created_payments',
    )

    class Meta:
        ordering = ['-received_at', '-id']
        indexes = [
            models.Index(fields=['organization', 'direction', 'status']),
            models.Index(fields=['organization', '-received_at']),
        ]


class PaymentAllocation(TimestampedModel):
    """Links a Payment to one or more Invoices (one payment can cover many)."""
    payment = models.ForeignKey(Payment, on_delete=models.CASCADE, related_name='allocations')
    invoice = models.ForeignKey(Invoice, on_delete=models.CASCADE, related_name='allocations')
    amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0'))

    class Meta:
        ordering = ['payment', 'id']


# ---------------------------------------------------------------------------
# Payment requests (client-facing request-for-payment links, Phase 3c)
# ---------------------------------------------------------------------------

class PaymentRequest(TimestampedModel):
    STATUSES = [
        ('pending', 'Pending'),
        ('paid', 'Paid'),
        ('cancelled', 'Cancelled'),
    ]
    organization = models.ForeignKey(
        'accounts.Organization', on_delete=models.CASCADE, related_name='payment_requests',
    )
    lead = models.ForeignKey(
        'leads.Lead', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='payment_requests',
    )
    client = models.ForeignKey(
        'crm.Client', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='payment_requests',
    )
    currency = models.ForeignKey(
        'core.Currency', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='payment_requests',
    )
    amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0'))
    status = models.CharField(max_length=16, choices=STATUSES, default='pending')
    due_date = models.DateField(null=True, blank=True)
    public_token = models.CharField(max_length=64, unique=True,
                                    help_text='Used in /i/<token>/ public URL.')
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [models.Index(fields=['organization', 'status'])]


class PaymentRequestLine(TimestampedModel):
    payment_request = models.ForeignKey(
        PaymentRequest, on_delete=models.CASCADE, related_name='lines',
    )
    description = models.CharField(max_length=400)
    amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0'))

    class Meta:
        ordering = ['payment_request', 'id']


# ---------------------------------------------------------------------------
# Bank reconciliation
# ---------------------------------------------------------------------------

class BankTransaction(TimestampedModel):
    """
    A line pulled from a bank statement (CSV import or manual entry).
    `reconciled_with` links to the Payment it was matched to.
    """
    bank_account = models.ForeignKey(
        BankAccount, on_delete=models.CASCADE, related_name='transactions',
    )
    transaction_date = models.DateField()
    amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0'),
                                 help_text='Positive = credit to us, negative = debit.')
    description = models.CharField(max_length=400, blank=True)
    reference = models.CharField(max_length=120, blank=True)
    reconciled_with = models.ForeignKey(
        Payment, null=True, blank=True,
        on_delete=models.SET_NULL, related_name='bank_transactions',
    )

    class Meta:
        ordering = ['-transaction_date', '-id']
        indexes = [models.Index(fields=['bank_account', '-transaction_date'])]


# ---------------------------------------------------------------------------
# Ledger (double-entry)
# ---------------------------------------------------------------------------

class LedgerEntry(TimestampedModel):
    """
    A single line in the general ledger. Posted in balanced batches by
    `finance/services/journal.py`. Reversals create inverse entries linked
    via `reversed_by`.
    """
    organization = models.ForeignKey(
        'accounts.Organization', on_delete=models.CASCADE, related_name='ledger_entries',
    )
    batch_id = models.CharField(max_length=40, db_index=True,
                                help_text='All entries posted together share a batch_id.')
    entry_date = models.DateField()

    account_code = models.CharField(max_length=40, db_index=True)
    account_name = models.CharField(max_length=200)

    debit = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0'))
    credit = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0'))
    currency = models.ForeignKey(
        'core.Currency', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='ledger_entries',
    )

    # Source reference — polymorphic-ish pointer
    reference_type = models.CharField(max_length=40, blank=True,
                                      help_text='e.g. "invoice", "payment", "manual".')
    reference_id = models.PositiveIntegerField(null=True, blank=True)

    reversed = models.BooleanField(default=False)
    reversed_by = models.ForeignKey(
        'self', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='reverses',
    )
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ['-entry_date', 'batch_id', 'id']
        indexes = [
            models.Index(fields=['organization', '-entry_date']),
            models.Index(fields=['organization', 'account_code']),
            models.Index(fields=['batch_id']),
        ]
