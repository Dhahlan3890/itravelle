from rest_framework import serializers

from .models import (
    Invoice, InvoiceLineItem,
    Payment, PaymentAllocation,
    PaymentRequest, PaymentRequestLine,
    BankAccount, BankTransaction,
    LedgerEntry,
)


class InvoiceLineItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = InvoiceLineItem
        fields = [
            'id', 'invoice', 'position', 'description',
            'quantity', 'unit_price', 'tax_rate', 'line_total',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
        extra_kwargs = {'invoice': {'required': False}}


class InvoiceSerializer(serializers.ModelSerializer):
    status_label = serializers.CharField(source='get_status_display', read_only=True)
    type_label = serializers.CharField(source='get_invoice_type_display', read_only=True)
    currency_code = serializers.SerializerMethodField(read_only=True)
    client_name = serializers.SerializerMethodField(read_only=True)
    amount_paid = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True)
    balance_due = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True)
    line_items = InvoiceLineItemSerializer(many=True, read_only=True)

    def get_currency_code(self, obj):
        return obj.currency.code if obj.currency_id else None

    def get_client_name(self, obj):
        return obj.client.name if obj.client_id else ''

    class Meta:
        model = Invoice
        fields = [
            'id', 'organization',
            'client', 'client_name', 'sub_account', 'lead',
            'invoice_type', 'type_label',
            'number',
            'status', 'status_label',
            'issue_date', 'due_date',
            'currency', 'currency_code',
            'subtotal', 'tax_total', 'total',
            'amount_paid', 'balance_due',
            'notes', 'created_by',
            'line_items',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class BankAccountSerializer(serializers.ModelSerializer):
    currency_code = serializers.SerializerMethodField(read_only=True)

    def get_currency_code(self, obj):
        return obj.currency.code if obj.currency_id else None

    class Meta:
        model = BankAccount
        fields = [
            'id', 'organization', 'name', 'bank_name', 'account_number',
            'currency', 'currency_code', 'opening_balance', 'is_active', 'notes',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class PaymentAllocationSerializer(serializers.ModelSerializer):
    class Meta:
        model = PaymentAllocation
        fields = ['id', 'payment', 'invoice', 'amount', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']
        extra_kwargs = {'payment': {'required': False}}


class PaymentSerializer(serializers.ModelSerializer):
    status_label = serializers.CharField(source='get_status_display', read_only=True)
    direction_label = serializers.CharField(source='get_direction_display', read_only=True)
    currency_code = serializers.SerializerMethodField(read_only=True)
    allocations = PaymentAllocationSerializer(many=True, read_only=True)

    def get_currency_code(self, obj):
        return obj.currency.code if obj.currency_id else None

    class Meta:
        model = Payment
        fields = [
            'id', 'organization',
            'direction', 'direction_label',
            'client', 'supplier_name',
            'currency', 'currency_code',
            'amount', 'method',
            'status', 'status_label',
            'reference', 'received_at',
            'bank_account', 'notes', 'created_by',
            'allocations',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class PaymentRequestLineSerializer(serializers.ModelSerializer):
    class Meta:
        model = PaymentRequestLine
        fields = ['id', 'payment_request', 'description', 'amount',
                  'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']
        extra_kwargs = {'payment_request': {'required': False}}


class PaymentRequestSerializer(serializers.ModelSerializer):
    status_label = serializers.CharField(source='get_status_display', read_only=True)
    currency_code = serializers.SerializerMethodField(read_only=True)
    lines = PaymentRequestLineSerializer(many=True, read_only=True)

    def get_currency_code(self, obj):
        return obj.currency.code if obj.currency_id else None

    class Meta:
        model = PaymentRequest
        fields = [
            'id', 'organization', 'lead', 'client',
            'currency', 'currency_code',
            'amount', 'status', 'status_label',
            'due_date', 'public_token', 'notes',
            'lines',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'public_token', 'created_at', 'updated_at']


class BankTransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = BankTransaction
        fields = [
            'id', 'bank_account', 'transaction_date', 'amount',
            'description', 'reference', 'reconciled_with',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class LedgerEntrySerializer(serializers.ModelSerializer):
    class Meta:
        model = LedgerEntry
        fields = [
            'id', 'organization', 'batch_id', 'entry_date',
            'account_code', 'account_name',
            'debit', 'credit', 'currency',
            'reference_type', 'reference_id',
            'reversed', 'reversed_by', 'notes',
            'created_at', 'updated_at',
        ]
        read_only_fields = fields  # ledger is immutable through the API
