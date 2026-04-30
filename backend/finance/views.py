import secrets
from datetime import date

from django.http import HttpResponse
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import (
    Invoice, InvoiceLineItem,
    Payment, PaymentAllocation,
    PaymentRequest, PaymentRequestLine,
    BankAccount, BankTransaction,
    LedgerEntry,
)
from .serializers import (
    InvoiceSerializer, InvoiceLineItemSerializer,
    PaymentSerializer, PaymentAllocationSerializer,
    PaymentRequestSerializer, PaymentRequestLineSerializer,
    BankAccountSerializer, BankTransactionSerializer,
    LedgerEntrySerializer,
)
from .services import reports as reports_svc


# ---------------------------------------------------------------------------
# Helpers (mirrored from crm/views and leads/views for org scoping)
# ---------------------------------------------------------------------------

def _org_scope(qs, user):
    if not user.is_authenticated:
        return qs
    if getattr(user, 'is_platform_staff', False):
        return qs
    if user.organization_id:
        return qs.filter(organization_id=user.organization_id)
    return qs.none()


def _inject_org(data, user):
    if 'organization' not in data and user.is_authenticated and user.organization_id:
        data['organization'] = user.organization_id
    return data


INVOICE_NUMBER_PREFIX = {'proforma': 'PF', 'tax': 'TX', 'credit': 'CN'}


def _next_invoice_number(org_id: int, invoice_type: str) -> str:
    """Return the next available invoice number for this org + type + year.

    Format: <PREFIX>-<YYYY>-<NNNN> e.g. ``PF-2026-0001``. Pads to 4 digits
    and scans only this org's existing numbers with the same prefix.
    """
    prefix = INVOICE_NUMBER_PREFIX.get(invoice_type, 'IN')
    year = date.today().year
    pat = f'{prefix}-{year}-'
    existing = Invoice.objects.filter(
        organization_id=org_id, number__startswith=pat,
    ).values_list('number', flat=True)
    highest = 0
    for n in existing:
        try:
            highest = max(highest, int(n.rsplit('-', 1)[-1]))
        except (ValueError, IndexError):
            pass
    return f'{prefix}-{year}-{highest + 1:04d}'


# ---------------------------------------------------------------------------
# Invoices
# ---------------------------------------------------------------------------

@api_view(['GET', 'POST'])
def invoice_list(request):
    qs = _org_scope(Invoice.objects.all(), request.user)
    if request.method == 'GET':
        status_f = request.query_params.get('status')
        itype = request.query_params.get('type')
        client = request.query_params.get('client')
        if status_f:
            qs = qs.filter(status=status_f)
        if itype:
            qs = qs.filter(invoice_type=itype)
        if client:
            qs = qs.filter(client_id=client)
        return Response(InvoiceSerializer(qs, many=True).data)

    data = _inject_org(dict(request.data), request.user)
    # Default issue_date to today if not provided (form uses this)
    if not data.get('issue_date'):
        data['issue_date'] = date.today().isoformat()
    # Auto-generate number if blank
    if not (data.get('number') or '').strip():
        itype = data.get('invoice_type') or 'proforma'
        data['number'] = _next_invoice_number(data.get('organization'), itype)
    ser = InvoiceSerializer(data=data)
    ser.is_valid(raise_exception=True)
    inv = ser.save()
    return Response(InvoiceSerializer(inv).data, status=status.HTTP_201_CREATED)


@api_view(['GET'])
def invoice_pdf(request, pk):
    """Render the invoice to PDF bytes and return as application/pdf."""
    from .services.invoice_pdf import render_invoice_pdf, PdfRenderError
    try:
        inv = _org_scope(Invoice.objects.all(), request.user).get(pk=pk)
    except Invoice.DoesNotExist:
        return Response({'error': 'Invoice not found.'}, status=404)
    try:
        pdf = render_invoice_pdf(inv)
    except PdfRenderError as e:
        return Response({'error': str(e)}, status=500)
    resp = HttpResponse(pdf, content_type='application/pdf')
    fname = (inv.number or f'invoice-{inv.pk}').replace('/', '-')
    resp['Content-Disposition'] = f'inline; filename="{fname}.pdf"'
    return resp


@api_view(['GET', 'PUT', 'PATCH', 'DELETE'])
def invoice_detail(request, pk):
    try:
        inv = _org_scope(Invoice.objects.all(), request.user).get(pk=pk)
    except Invoice.DoesNotExist:
        return Response({'error': 'Invoice not found.'}, status=404)

    if request.method == 'GET':
        return Response(InvoiceSerializer(inv).data)
    if request.method in ('PUT', 'PATCH'):
        ser = InvoiceSerializer(inv, data=request.data, partial=(request.method == 'PATCH'))
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(InvoiceSerializer(inv).data)
    inv.delete()
    return Response(status=204)


@api_view(['GET', 'POST'])
def invoice_line_items(request, pk):
    try:
        inv = _org_scope(Invoice.objects.all(), request.user).get(pk=pk)
    except Invoice.DoesNotExist:
        return Response({'error': 'Invoice not found.'}, status=404)

    if request.method == 'GET':
        return Response(InvoiceLineItemSerializer(inv.line_items.all(), many=True).data)

    data = dict(request.data)
    data['invoice'] = inv.pk
    ser = InvoiceLineItemSerializer(data=data)
    ser.is_valid(raise_exception=True)
    line = ser.save()
    return Response(InvoiceLineItemSerializer(line).data, status=status.HTTP_201_CREATED)


# ---------------------------------------------------------------------------
# Payments
# ---------------------------------------------------------------------------

@api_view(['GET', 'POST'])
def payment_list(request):
    qs = _org_scope(Payment.objects.all(), request.user)
    if request.method == 'GET':
        direction = request.query_params.get('direction')
        status_f = request.query_params.get('status')
        if direction:
            qs = qs.filter(direction=direction)
        if status_f:
            qs = qs.filter(status=status_f)
        return Response(PaymentSerializer(qs, many=True).data)

    data = _inject_org(dict(request.data), request.user)
    if not data.get('received_at'):
        data['received_at'] = date.today().isoformat()
    ser = PaymentSerializer(data=data)
    ser.is_valid(raise_exception=True)
    p = ser.save()
    return Response(PaymentSerializer(p).data, status=status.HTTP_201_CREATED)


@api_view(['GET', 'PUT', 'PATCH', 'DELETE'])
def payment_detail(request, pk):
    try:
        p = _org_scope(Payment.objects.all(), request.user).get(pk=pk)
    except Payment.DoesNotExist:
        return Response({'error': 'Payment not found.'}, status=404)

    if request.method == 'GET':
        return Response(PaymentSerializer(p).data)
    if request.method in ('PUT', 'PATCH'):
        ser = PaymentSerializer(p, data=request.data, partial=(request.method == 'PATCH'))
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(PaymentSerializer(p).data)
    p.delete()
    return Response(status=204)


@api_view(['GET', 'POST'])
def payment_allocations(request, pk):
    try:
        p = _org_scope(Payment.objects.all(), request.user).get(pk=pk)
    except Payment.DoesNotExist:
        return Response({'error': 'Payment not found.'}, status=404)

    if request.method == 'GET':
        return Response(PaymentAllocationSerializer(p.allocations.all(), many=True).data)

    data = dict(request.data)
    data['payment'] = p.pk
    ser = PaymentAllocationSerializer(data=data)
    ser.is_valid(raise_exception=True)
    alloc = ser.save()
    return Response(PaymentAllocationSerializer(alloc).data, status=status.HTTP_201_CREATED)


# ---------------------------------------------------------------------------
# Payment requests
# ---------------------------------------------------------------------------

@api_view(['GET', 'POST'])
def payment_request_list(request):
    qs = _org_scope(PaymentRequest.objects.all(), request.user)
    if request.method == 'GET':
        status_f = request.query_params.get('status')
        if status_f:
            qs = qs.filter(status=status_f)
        return Response(PaymentRequestSerializer(qs, many=True).data)

    data = _inject_org(dict(request.data), request.user)
    data.setdefault('public_token', secrets.token_urlsafe(24))
    ser = PaymentRequestSerializer(data=data)
    ser.is_valid(raise_exception=True)
    pr = ser.save()
    return Response(PaymentRequestSerializer(pr).data, status=status.HTTP_201_CREATED)


@api_view(['GET', 'PUT', 'PATCH', 'DELETE'])
def payment_request_detail(request, pk):
    try:
        pr = _org_scope(PaymentRequest.objects.all(), request.user).get(pk=pk)
    except PaymentRequest.DoesNotExist:
        return Response({'error': 'Payment request not found.'}, status=404)

    if request.method == 'GET':
        return Response(PaymentRequestSerializer(pr).data)
    if request.method in ('PUT', 'PATCH'):
        ser = PaymentRequestSerializer(pr, data=request.data, partial=(request.method == 'PATCH'))
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(PaymentRequestSerializer(pr).data)
    pr.delete()
    return Response(status=204)


@api_view(['GET', 'POST'])
def payment_request_lines(request, pk):
    try:
        pr = _org_scope(PaymentRequest.objects.all(), request.user).get(pk=pk)
    except PaymentRequest.DoesNotExist:
        return Response({'error': 'Payment request not found.'}, status=404)

    if request.method == 'GET':
        return Response(PaymentRequestLineSerializer(pr.lines.all(), many=True).data)

    data = dict(request.data)
    data['payment_request'] = pr.pk
    ser = PaymentRequestLineSerializer(data=data)
    ser.is_valid(raise_exception=True)
    line = ser.save()
    return Response(PaymentRequestLineSerializer(line).data, status=status.HTTP_201_CREATED)


# ---------------------------------------------------------------------------
# Bank accounts + transactions
# ---------------------------------------------------------------------------

@api_view(['GET', 'POST'])
def bank_account_list(request):
    qs = _org_scope(BankAccount.objects.all(), request.user)
    if request.method == 'GET':
        return Response(BankAccountSerializer(qs, many=True).data)

    data = _inject_org(dict(request.data), request.user)
    ser = BankAccountSerializer(data=data)
    ser.is_valid(raise_exception=True)
    ba = ser.save()
    return Response(BankAccountSerializer(ba).data, status=status.HTTP_201_CREATED)


@api_view(['GET', 'PUT', 'PATCH', 'DELETE'])
def bank_account_detail(request, pk):
    try:
        ba = _org_scope(BankAccount.objects.all(), request.user).get(pk=pk)
    except BankAccount.DoesNotExist:
        return Response({'error': 'Bank account not found.'}, status=404)

    if request.method == 'GET':
        return Response(BankAccountSerializer(ba).data)
    if request.method in ('PUT', 'PATCH'):
        ser = BankAccountSerializer(ba, data=request.data, partial=(request.method == 'PATCH'))
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(BankAccountSerializer(ba).data)
    ba.delete()
    return Response(status=204)


@api_view(['GET', 'POST'])
def bank_transactions(request, pk):
    try:
        ba = _org_scope(BankAccount.objects.all(), request.user).get(pk=pk)
    except BankAccount.DoesNotExist:
        return Response({'error': 'Bank account not found.'}, status=404)

    if request.method == 'GET':
        return Response(BankTransactionSerializer(ba.transactions.all(), many=True).data)

    data = dict(request.data)
    data['bank_account'] = ba.pk
    ser = BankTransactionSerializer(data=data)
    ser.is_valid(raise_exception=True)
    tx = ser.save()
    return Response(BankTransactionSerializer(tx).data, status=status.HTTP_201_CREATED)


# ---------------------------------------------------------------------------
# Ledger (read-only)
# ---------------------------------------------------------------------------

@api_view(['GET'])
def ledger_list(request):
    qs = _org_scope(LedgerEntry.objects.all(), request.user)
    batch = request.query_params.get('batch_id')
    code = request.query_params.get('account_code')
    if batch:
        qs = qs.filter(batch_id=batch)
    if code:
        qs = qs.filter(account_code=code)
    return Response(LedgerEntrySerializer(qs[:500], many=True).data)


# ---------------------------------------------------------------------------
# Reports
# ---------------------------------------------------------------------------

@api_view(['GET'])
def report_running_balance(request):
    if not request.user.is_authenticated or not request.user.organization_id:
        return Response({'error': 'Authentication required.'}, status=401)
    client_id = request.query_params.get('client')
    bal = reports_svc.running_balance(
        organization=request.user.organization,
        client_id=int(client_id) if client_id else None,
    )
    return Response({'balance': str(bal)})


@api_view(['GET'])
def report_profit_loss(request):
    if not request.user.is_authenticated or not request.user.organization_id:
        return Response({'error': 'Authentication required.'}, status=401)
    data = reports_svc.profit_loss(
        organization=request.user.organization,
        date_from=request.query_params.get('from'),
        date_to=request.query_params.get('to'),
    )
    return Response({k: (str(v) if hasattr(v, 'quantize') else v) for k, v in data.items()})


@api_view(['GET'])
def report_client_statement(request, client_id):
    if not request.user.is_authenticated or not request.user.organization_id:
        return Response({'error': 'Authentication required.'}, status=401)
    data = reports_svc.client_statement(
        organization=request.user.organization,
        client_id=client_id,
        date_from=request.query_params.get('from'),
        date_to=request.query_params.get('to'),
    )
    data['balance'] = str(data['balance'])
    return Response(data)
