from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework import status

from integrations import IntegrationError
from integrations import gemini as gemini_client

from .models import Trip, Service, ManualQuote, Hotel, Supplier
from .serializers import (
    TripListSerializer, TripDetailSerializer,
    ServiceSerializer, ManualQuoteSerializer,
    HotelSerializer, SupplierSerializer,
)


# ---------------------------------------------------------------------------
# Helpers — org scoping
# ---------------------------------------------------------------------------

def _trips_for_user(user):
    """A user sees trips in their own org; platform staff see all."""
    if not user.is_authenticated:
        return Trip.objects.all()  # dev: AllowAny default; Phase 6 will tighten
    if getattr(user, 'is_platform_staff', False):
        return Trip.objects.all()
    if user.organization_id:
        return Trip.objects.filter(organization_id=user.organization_id)
    return Trip.objects.none()


# ---------------------------------------------------------------------------
# Trips
# ---------------------------------------------------------------------------

@api_view(['GET', 'POST'])
def trip_list(request):
    qs = _trips_for_user(request.user)

    if request.method == 'GET':
        status_f = request.query_params.get('status')
        q = request.query_params.get('q')
        client = request.query_params.get('client_org')
        if status_f:
            qs = qs.filter(status=status_f)
        if client:
            qs = qs.filter(client_org_id=client)
        if q:
            qs = qs.filter(name__icontains=q) | qs.filter(reference__icontains=q)
        return Response(TripListSerializer(qs, many=True).data)

    data = dict(request.data)
    # Default organization to the caller's org if not supplied
    if 'organization' not in data and request.user.is_authenticated and request.user.organization_id:
        data['organization'] = request.user.organization_id
    if 'owner' not in data and request.user.is_authenticated:
        data['owner'] = request.user.pk
    ser = TripDetailSerializer(data=data)
    ser.is_valid(raise_exception=True)
    trip = ser.save()
    return Response(TripDetailSerializer(trip).data, status=status.HTTP_201_CREATED)


@api_view(['GET', 'PUT', 'DELETE'])
def trip_detail(request, pk):
    try:
        trip = _trips_for_user(request.user).get(pk=pk)
    except Trip.DoesNotExist:
        return Response({'error': 'Trip not found.'}, status=404)

    if request.method == 'GET':
        return Response(TripDetailSerializer(trip).data)

    if request.method == 'PUT':
        ser = TripDetailSerializer(trip, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(TripDetailSerializer(trip).data)

    trip.delete()
    return Response(status=204)


@api_view(['POST'])
def trip_recalc(request, pk):
    try:
        trip = _trips_for_user(request.user).get(pk=pk)
    except Trip.DoesNotExist:
        return Response({'error': 'Trip not found.'}, status=404)
    trip.recalc_totals()
    return Response(TripDetailSerializer(trip).data)


@api_view(['POST'])
def trip_duplicate(request, pk):
    try:
        trip = _trips_for_user(request.user).get(pk=pk)
    except Trip.DoesNotExist:
        return Response({'error': 'Trip not found.'}, status=404)

    services = list(trip.services.all())
    trip.pk = None
    trip.reference = ''
    trip.name = f'{trip.name} (copy)'
    trip.status = 'draft'
    trip.save()
    for s in services:
        s.pk = None
        s.trip = trip
        s.status = 'draft'
        s.save()
    trip.recalc_totals()
    return Response(TripDetailSerializer(trip).data, status=status.HTTP_201_CREATED)


# ---------------------------------------------------------------------------
# Services (nested under trips)
# ---------------------------------------------------------------------------

@api_view(['GET', 'POST'])
def trip_services(request, pk):
    try:
        trip = _trips_for_user(request.user).get(pk=pk)
    except Trip.DoesNotExist:
        return Response({'error': 'Trip not found.'}, status=404)

    if request.method == 'GET':
        return Response(ServiceSerializer(trip.services.all(), many=True).data)

    data = dict(request.data)
    data['trip'] = trip.pk
    ser = ServiceSerializer(data=data)
    ser.is_valid(raise_exception=True)
    service = ser.save()
    trip.recalc_totals()
    return Response(ServiceSerializer(service).data, status=status.HTTP_201_CREATED)


@api_view(['GET', 'PUT', 'DELETE'])
def service_detail(request, pk):
    try:
        service = Service.objects.get(pk=pk)
    except Service.DoesNotExist:
        return Response({'error': 'Service not found.'}, status=404)

    # Enforce org scope via parent trip
    if not _trips_for_user(request.user).filter(pk=service.trip_id).exists():
        return Response({'error': 'Service not found.'}, status=404)

    if request.method == 'GET':
        return Response(ServiceSerializer(service).data)

    if request.method == 'PUT':
        ser = ServiceSerializer(service, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        ser.save()
        service.trip.recalc_totals()
        return Response(ServiceSerializer(service).data)

    trip = service.trip
    service.delete()
    trip.recalc_totals()
    return Response(status=204)


@api_view(['POST'])
def service_reorder(request, pk):
    """POST body: { "order": [service_id, service_id, ...] }"""
    try:
        trip = _trips_for_user(request.user).get(pk=pk)
    except Trip.DoesNotExist:
        return Response({'error': 'Trip not found.'}, status=404)

    order = request.data.get('order') or []
    if not isinstance(order, list):
        return Response({'error': '`order` must be a list of service ids.'}, status=400)

    for idx, sid in enumerate(order):
        Service.objects.filter(pk=sid, trip=trip).update(position=idx)
    return Response(ServiceSerializer(trip.services.all(), many=True).data)


# ---------------------------------------------------------------------------
# Manual Quotes (L3) — parse stub; real Gemini call lands in Phase 3
# ---------------------------------------------------------------------------

@api_view(['GET', 'POST'])
def manual_quote_list(request):
    qs = ManualQuote.objects.all()
    if request.user.is_authenticated and not getattr(request.user, 'is_platform_staff', False):
        if request.user.organization_id:
            qs = qs.filter(organization_id=request.user.organization_id)
        else:
            qs = qs.none()

    if request.method == 'GET':
        return Response(ManualQuoteSerializer(qs, many=True).data)

    data = dict(request.data)
    if 'organization' not in data and request.user.is_authenticated and request.user.organization_id:
        data['organization'] = request.user.organization_id
    ser = ManualQuoteSerializer(data=data)
    ser.is_valid(raise_exception=True)
    mq = ser.save(created_by=request.user if request.user.is_authenticated else None)
    return Response(ManualQuoteSerializer(mq).data, status=status.HTTP_201_CREATED)


@api_view(['GET', 'DELETE'])
def manual_quote_detail(request, pk):
    try:
        mq = ManualQuote.objects.get(pk=pk)
    except ManualQuote.DoesNotExist:
        return Response({'error': 'ManualQuote not found.'}, status=404)

    if request.method == 'GET':
        return Response(ManualQuoteSerializer(mq).data)
    mq.delete()
    return Response(status=204)


@api_view(['POST'])
def manual_quote_parse(request, pk):
    """
    Run the 'manual_quote_parser' Gemini prompt over raw_input and store the
    structured result in parsed_json. Body may override prompt_key.
    """
    try:
        mq = ManualQuote.objects.get(pk=pk)
    except ManualQuote.DoesNotExist:
        return Response({'error': 'ManualQuote not found.'}, status=404)

    prompt_key = request.data.get('prompt_key') or 'manual_quote_parser'
    mq.status = 'parsing'
    mq.save(update_fields=['status', 'updated_at'])

    try:
        parsed, prompt, version = gemini_client.parse_manual_quote(
            mq.raw_input, prompt_key=prompt_key,
        )
    except IntegrationError as e:
        mq.status = 'failed'
        mq.parse_error = e.message
        mq.save(update_fields=['status', 'parse_error', 'updated_at'])
        return Response({'error': e.message, 'provider': e.provider}, status=e.status_code)

    mq.parsed_json = parsed
    mq.prompt_key = prompt.key
    mq.prompt_version = version.version
    mq.parse_error = ''
    mq.status = 'parsed'
    mq.save()
    return Response(ManualQuoteSerializer(mq).data)


@api_view(['POST'])
def manual_quote_import(request, pk):
    """
    Turn parsed_json.services into Service rows on the linked Trip.
    Expects parsed_json shape: {"services": [{service_type, title, ...}, ...]}
    """
    try:
        mq = ManualQuote.objects.get(pk=pk)
    except ManualQuote.DoesNotExist:
        return Response({'error': 'ManualQuote not found.'}, status=404)

    if mq.status not in ('parsed', 'imported'):
        return Response({'error': f'Cannot import from status "{mq.status}".'}, status=400)
    if not mq.trip_id:
        return Response({'error': 'ManualQuote has no trip linked.'}, status=400)

    services_data = (mq.parsed_json or {}).get('services', [])
    created_ids = []
    errors = []
    for idx, entry in enumerate(services_data):
        entry = dict(entry)
        entry['trip'] = mq.trip_id
        entry.setdefault('layer', 'l3_manual')
        entry.setdefault('source', 'gemini')
        ser = ServiceSerializer(data=entry)
        if ser.is_valid():
            svc = ser.save()
            created_ids.append(svc.pk)
        else:
            errors.append({'index': idx, 'errors': ser.errors, 'input': entry})

    mq.imported_service_ids = created_ids
    mq.status = 'imported' if created_ids else 'parsed'
    mq.save()
    if created_ids:
        mq.trip.recalc_totals()
    return Response({
        **ManualQuoteSerializer(mq).data,
        'import_errors': errors,
    })


# ---------------------------------------------------------------------------
# Hotels — per-organization
# ---------------------------------------------------------------------------

def _org_scoped(qs, user):
    if not user.is_authenticated:
        return qs
    if getattr(user, 'is_platform_staff', False):
        return qs
    if user.organization_id:
        return qs.filter(organization_id=user.organization_id)
    return qs.none()


@api_view(['GET', 'POST'])
def hotel_list(request):
    qs = _org_scoped(Hotel.objects.all(), request.user)

    if request.method == 'GET':
        q = (request.query_params.get('q') or '').strip()
        if q:
            qs = qs.filter(name__icontains=q) | qs.filter(chain__icontains=q) | qs.filter(city__icontains=q)
        return Response(HotelSerializer(qs, many=True).data)

    data = dict(request.data)
    if request.user.is_authenticated and request.user.organization_id:
        data['organization'] = request.user.organization_id
    ser = HotelSerializer(data=data)
    ser.is_valid(raise_exception=True)
    obj = ser.save(organization_id=data.get('organization'))
    return Response(HotelSerializer(obj).data, status=status.HTTP_201_CREATED)


@api_view(['GET', 'PUT', 'PATCH', 'DELETE'])
def hotel_detail(request, pk):
    try:
        obj = _org_scoped(Hotel.objects.all(), request.user).get(pk=pk)
    except Hotel.DoesNotExist:
        return Response({'error': 'Hotel not found.'}, status=404)

    if request.method == 'GET':
        return Response(HotelSerializer(obj).data)
    if request.method in ('PUT', 'PATCH'):
        ser = HotelSerializer(obj, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(HotelSerializer(obj).data)
    obj.delete()
    return Response(status=204)


# ---------------------------------------------------------------------------
# Suppliers — per-organization
# ---------------------------------------------------------------------------

@api_view(['GET', 'POST'])
def supplier_list(request):
    qs = _org_scoped(Supplier.objects.all(), request.user)

    if request.method == 'GET':
        q = (request.query_params.get('q') or '').strip()
        type_f = (request.query_params.get('type') or '').strip()
        if type_f:
            qs = qs.filter(type=type_f)
        if q:
            qs = qs.filter(name__icontains=q) | qs.filter(contact_name__icontains=q) | qs.filter(tax_id__icontains=q)
        return Response(SupplierSerializer(qs, many=True).data)

    data = dict(request.data)
    if request.user.is_authenticated and request.user.organization_id:
        data['organization'] = request.user.organization_id
    ser = SupplierSerializer(data=data)
    ser.is_valid(raise_exception=True)
    obj = ser.save(organization_id=data.get('organization'))
    return Response(SupplierSerializer(obj).data, status=status.HTTP_201_CREATED)


@api_view(['GET', 'PUT', 'PATCH', 'DELETE'])
def supplier_detail(request, pk):
    try:
        obj = _org_scoped(Supplier.objects.all(), request.user).get(pk=pk)
    except Supplier.DoesNotExist:
        return Response({'error': 'Supplier not found.'}, status=404)

    if request.method == 'GET':
        return Response(SupplierSerializer(obj).data)
    if request.method in ('PUT', 'PATCH'):
        ser = SupplierSerializer(obj, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(SupplierSerializer(obj).data)
    obj.delete()
    return Response(status=204)
