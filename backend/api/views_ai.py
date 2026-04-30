"""
AI / integrations endpoints — L1 SerpApi flight+hotel search, L3 Gemini parsing
wiring, and live FX fetch.
"""
from rest_framework.decorators import api_view
from rest_framework.response import Response

from integrations import IntegrationError
from integrations import serpapi as serpapi_client
from integrations import gemini as gemini_client
from integrations import frankfurter as fx_client

from .models import Trip, Service
from .serializers import ServiceSerializer


def _trip_for_user(user, pk):
    """Org-scoped trip fetch; returns Trip or None."""
    qs = Trip.objects.all()
    if user.is_authenticated and not getattr(user, 'is_platform_staff', False):
        if user.organization_id:
            qs = qs.filter(organization_id=user.organization_id)
        else:
            qs = qs.none()
    return qs.filter(pk=pk).first()


# ---------------------------------------------------------------------------
# SerpApi (L1) — flight + hotel search
# ---------------------------------------------------------------------------

@api_view(['POST'])
def ai_search_flights(request):
    """
    Body: {origin, destination, departure_date, return_date?, adults?, children?, cabin?, currency?}
    Returns: {count, results:[<service draft>]}
    """
    d = request.data
    required = ['origin', 'destination', 'departure_date']
    missing = [f for f in required if not d.get(f)]
    if missing:
        return Response({'error': f'Missing: {", ".join(missing)}'}, status=400)
    try:
        result = serpapi_client.search_flights(
            origin=d['origin'],
            destination=d['destination'],
            departure_date=d['departure_date'],
            return_date=d.get('return_date'),
            adults=int(d.get('adults', 1)),
            children=int(d.get('children', 0)),
            cabin=d.get('cabin', 'economy'),
            currency=d.get('currency', 'USD'),
        )
    except IntegrationError as e:
        return Response({'error': e.message, 'provider': e.provider}, status=e.status_code)
    return Response(result)


@api_view(['POST'])
def ai_search_hotels(request):
    """Body: {query, check_in, check_out, adults?, children?, currency?}"""
    d = request.data
    required = ['query', 'check_in', 'check_out']
    missing = [f for f in required if not d.get(f)]
    if missing:
        return Response({'error': f'Missing: {", ".join(missing)}'}, status=400)
    try:
        result = serpapi_client.search_hotels(
            query=d['query'],
            check_in=d['check_in'],
            check_out=d['check_out'],
            adults=int(d.get('adults', 2)),
            children=int(d.get('children', 0)),
            currency=d.get('currency', 'USD'),
        )
    except IntegrationError as e:
        return Response({'error': e.message, 'provider': e.provider}, status=e.status_code)
    return Response(result)


@api_view(['POST'])
def ai_save_to_trip(request, pk):
    """
    Persist AI-drafted services (from /ai/search-flights|hotels/) to a trip.
    Body: {services: [<draft>, ...]}
    """
    trip = _trip_for_user(request.user, pk)
    if not trip:
        return Response({'error': 'Trip not found.'}, status=404)
    drafts = request.data.get('services') or []
    if not isinstance(drafts, list):
        return Response({'error': '`services` must be a list.'}, status=400)

    created = []
    errors = []
    for entry in drafts:
        entry = dict(entry)
        entry['trip'] = trip.pk
        entry.setdefault('layer', 'l1_ai')
        entry.setdefault('ai_generated', True)
        ser = ServiceSerializer(data=entry)
        if ser.is_valid():
            svc = ser.save()
            created.append(ServiceSerializer(svc).data)
        else:
            errors.append(ser.errors)
    trip.recalc_totals()
    return Response({'created': created, 'errors': errors}, status=201 if created else 400)


# ---------------------------------------------------------------------------
# Gemini (L3) — live FX fetch
# ---------------------------------------------------------------------------

@api_view(['GET'])
def ai_status(request):
    """Report which integrations are configured (keys present). Useful for UI."""
    return Response({
        'gemini': gemini_client.is_configured(),
        'serpapi': serpapi_client.is_configured(),
        'frankfurter': fx_client.is_configured(),
    })


@api_view(['POST'])
def fx_fetch(request):
    """
    Body: {from: 'USD', to: 'LKR', date?: 'YYYY-MM-DD'}
    Fetches from Frankfurter, upserts an ExchangeRate, returns it.
    """
    frm = (request.data.get('from') or '').upper()
    to = (request.data.get('to') or '').upper()
    on_date = request.data.get('date')
    if not frm or not to:
        return Response({'error': 'from and to currency codes required.'}, status=400)
    try:
        rate_obj, created, raw = fx_client.fetch_and_save(frm, to, on_date=on_date)
    except IntegrationError as e:
        return Response({'error': e.message, 'provider': e.provider}, status=e.status_code)
    return Response({
        'created': created,
        'from': frm, 'to': to,
        'rate': str(rate_obj.rate),
        'effective_date': rate_obj.effective_date,
        'source': rate_obj.source,
    }, status=201 if created else 200)
