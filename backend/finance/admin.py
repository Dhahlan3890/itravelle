from django.contrib import admin

from .models import (
    Invoice, InvoiceLineItem,
    Payment, PaymentAllocation,
    PaymentRequest, PaymentRequestLine,
    BankAccount, BankTransaction,
    LedgerEntry,
)


class InvoiceLineItemInline(admin.TabularInline):
    model = InvoiceLineItem
    extra = 0


@admin.register(Invoice)
class InvoiceAdmin(admin.ModelAdmin):
    list_display = ('number', 'invoice_type', 'status', 'client', 'issue_date', 'total', 'organization')
    list_filter = ('invoice_type', 'status', 'organization')
    search_fields = ('number', 'notes')
    raw_id_fields = ('organization', 'client', 'sub_account', 'lead', 'currency', 'created_by')
    inlines = [InvoiceLineItemInline]


class PaymentAllocationInline(admin.TabularInline):
    model = PaymentAllocation
    extra = 0
    raw_id_fields = ('invoice',)


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ('id', 'direction', 'amount', 'status', 'received_at', 'organization')
    list_filter = ('direction', 'status', 'method', 'organization')
    search_fields = ('reference', 'supplier_name', 'notes')
    raw_id_fields = ('organization', 'client', 'currency', 'bank_account', 'created_by')
    inlines = [PaymentAllocationInline]


class PaymentRequestLineInline(admin.TabularInline):
    model = PaymentRequestLine
    extra = 0


@admin.register(PaymentRequest)
class PaymentRequestAdmin(admin.ModelAdmin):
    list_display = ('id', 'client', 'amount', 'status', 'due_date', 'organization')
    list_filter = ('status', 'organization')
    raw_id_fields = ('organization', 'lead', 'client', 'currency')
    inlines = [PaymentRequestLineInline]


@admin.register(BankAccount)
class BankAccountAdmin(admin.ModelAdmin):
    list_display = ('name', 'bank_name', 'account_number', 'currency', 'is_active', 'organization')
    list_filter = ('is_active', 'organization')
    search_fields = ('name', 'bank_name', 'account_number')
    raw_id_fields = ('organization', 'currency')


@admin.register(BankTransaction)
class BankTransactionAdmin(admin.ModelAdmin):
    list_display = ('bank_account', 'transaction_date', 'amount', 'description', 'reconciled_with')
    list_filter = ('bank_account',)
    search_fields = ('description', 'reference')
    raw_id_fields = ('bank_account', 'reconciled_with')


@admin.register(LedgerEntry)
class LedgerEntryAdmin(admin.ModelAdmin):
    list_display = ('entry_date', 'account_code', 'account_name', 'debit', 'credit',
                    'reference_type', 'reference_id', 'reversed', 'batch_id')
    list_filter = ('reversed', 'organization', 'account_code')
    search_fields = ('batch_id', 'account_code', 'account_name', 'notes')
    raw_id_fields = ('organization', 'currency', 'reversed_by')
