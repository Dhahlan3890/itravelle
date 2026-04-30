from datetime import date
from decimal import Decimal

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from django.db.models import Count, Q, OuterRef, Subquery, IntegerField
from django.db.models.functions import Coalesce

from .models import Currency, ExchangeRate, Airport, Country, City, Prompt, PromptVersion
from .serializers import (
    CurrencySerializer, ExchangeRateSerializer, AirportSerializer,
    CountrySerializer, CitySerializer,
    PromptSerializer, PromptVersionSerializer,
)


# ---------------------------------------------------------------------------
# Currency
# ---------------------------------------------------------------------------

@api_view(['GET', 'POST'])
def currency_list(request):
    if request.method == 'GET':
        qs = Currency.objects.all()
        q = request.query_params.get('q')
        if q:
            qs = qs.filter(code__icontains=q) | qs.filter(name__icontains=q)
        return Response(CurrencySerializer(qs, many=True).data)
    ser = CurrencySerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    ser.save()
    return Response(ser.data, status=status.HTTP_201_CREATED)


@api_view(['GET', 'PUT', 'DELETE'])
def currency_detail(request, pk):
    try:
        cur = Currency.objects.get(pk=pk)
    except Currency.DoesNotExist:
        return Response({'error': 'Currency not found.'}, status=404)
    if request.method == 'GET':
        return Response(CurrencySerializer(cur).data)
    if request.method == 'PUT':
        ser = CurrencySerializer(cur, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(ser.data)
    cur.delete()
    return Response(status=204)


# ---------------------------------------------------------------------------
# Exchange Rates
# ---------------------------------------------------------------------------

@api_view(['GET', 'POST'])
def rate_list(request):
    if request.method == 'GET':
        qs = ExchangeRate.objects.select_related('from_currency', 'to_currency').all()
        frm = request.query_params.get('from')
        to = request.query_params.get('to')
        if frm:
            qs = qs.filter(from_currency__code__iexact=frm)
        if to:
            qs = qs.filter(to_currency__code__iexact=to)
        return Response(ExchangeRateSerializer(qs[:500], many=True).data)
    ser = ExchangeRateSerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    ser.save()
    return Response(ser.data, status=status.HTTP_201_CREATED)


@api_view(['GET'])
def rate_convert(request):
    """GET /api/core/rates/convert/?from=USD&to=LKR&amount=100"""
    frm = (request.query_params.get('from') or '').upper()
    to = (request.query_params.get('to') or '').upper()
    amount = request.query_params.get('amount', '1')
    if not frm or not to:
        return Response({'error': 'from and to currency codes required.'}, status=400)
    if frm == to:
        return Response({'from': frm, 'to': to, 'rate': '1', 'amount': amount, 'converted': amount})
    try:
        amount_dec = Decimal(amount)
    except Exception:
        return Response({'error': 'Invalid amount.'}, status=400)
    rate = (ExchangeRate.objects
            .filter(from_currency__code__iexact=frm, to_currency__code__iexact=to)
            .order_by('-effective_date').first())
    if not rate:
        return Response({'error': f'No rate found for {frm}->{to}.'}, status=404)
    converted = amount_dec * rate.rate
    return Response({
        'from': frm, 'to': to,
        'rate': str(rate.rate),
        'effective_date': rate.effective_date,
        'amount': str(amount_dec),
        'converted': str(converted.quantize(Decimal('0.01'))),
    })


# ---------------------------------------------------------------------------
# Countries + Cities
# ---------------------------------------------------------------------------

def _country_qs():
    """Annotate with city_count and airport_count (via the legacy string
    `country` field on Airport, matching by name)."""
    airport_count = (
        Airport.objects
        .filter(country__iexact=OuterRef('name'))
        .values('country').annotate(c=Count('id')).values('c')
    )
    return Country.objects.annotate(
        city_count=Count('cities', distinct=True),
        airport_count=Coalesce(Subquery(airport_count, output_field=IntegerField()), 0),
    )


def _city_qs():
    airport_count = (
        Airport.objects
        .filter(city__iexact=OuterRef('name'))
        .values('city').annotate(c=Count('id')).values('c')
    )
    return City.objects.select_related('country').annotate(
        airport_count=Coalesce(Subquery(airport_count, output_field=IntegerField()), 0),
    )


@api_view(['GET', 'POST'])
def country_list(request):
    if request.method == 'GET':
        qs = _country_qs()
        q = (request.query_params.get('q') or '').strip()
        if q:
            qs = qs.filter(Q(name__icontains=q) | Q(code__icontains=q) | Q(region__icontains=q))
        return Response(CountrySerializer(qs, many=True).data)
    ser = CountrySerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    obj = ser.save()
    return Response(CountrySerializer(_country_qs().get(pk=obj.pk)).data,
                    status=status.HTTP_201_CREATED)


@api_view(['GET', 'PUT', 'PATCH', 'DELETE'])
def country_detail(request, pk):
    try:
        obj = _country_qs().get(pk=pk)
    except Country.DoesNotExist:
        return Response({'error': 'Country not found.'}, status=404)
    if request.method == 'GET':
        return Response(CountrySerializer(obj).data)
    if request.method in ('PUT', 'PATCH'):
        ser = CountrySerializer(obj, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(CountrySerializer(_country_qs().get(pk=obj.pk)).data)
    obj.delete()
    return Response(status=204)


@api_view(['GET', 'POST'])
def city_list(request):
    if request.method == 'GET':
        qs = _city_qs()
        q = (request.query_params.get('q') or '').strip()
        country_id = request.query_params.get('country')
        if country_id:
            qs = qs.filter(country_id=country_id)
        if q:
            qs = qs.filter(Q(name__icontains=q) | Q(country__name__icontains=q))
        return Response(CitySerializer(qs, many=True).data)
    ser = CitySerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    obj = ser.save()
    return Response(CitySerializer(_city_qs().get(pk=obj.pk)).data,
                    status=status.HTTP_201_CREATED)


@api_view(['GET', 'PUT', 'PATCH', 'DELETE'])
def city_detail(request, pk):
    try:
        obj = _city_qs().get(pk=pk)
    except City.DoesNotExist:
        return Response({'error': 'City not found.'}, status=404)
    if request.method == 'GET':
        return Response(CitySerializer(obj).data)
    if request.method in ('PUT', 'PATCH'):
        ser = CitySerializer(obj, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(CitySerializer(_city_qs().get(pk=obj.pk)).data)
    obj.delete()
    return Response(status=204)


# ---------------------------------------------------------------------------
# Airports
# ---------------------------------------------------------------------------

@api_view(['GET', 'POST'])
def airport_list(request):
    if request.method == 'GET':
        qs = Airport.objects.all()
        q = (request.query_params.get('q') or '').strip()
        country = (request.query_params.get('country') or '').strip()
        airport_type = (request.query_params.get('type') or '').strip()
        if q:
            qs = (qs.filter(iata__icontains=q) | qs.filter(name__icontains=q)
                  | qs.filter(city__icontains=q) | qs.filter(country__icontains=q))
        if country:
            qs = qs.filter(Q(country__iexact=country) | Q(country_code__iexact=country))
        if airport_type:
            qs = qs.filter(airport_type=airport_type)
        return Response(AirportSerializer(qs[:500], many=True).data)
    ser = AirportSerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    ser.save()
    return Response(ser.data, status=status.HTTP_201_CREATED)


@api_view(['GET', 'PUT', 'DELETE'])
def airport_detail(request, pk):
    try:
        ap = Airport.objects.get(pk=pk)
    except Airport.DoesNotExist:
        return Response({'error': 'Airport not found.'}, status=404)
    if request.method == 'GET':
        return Response(AirportSerializer(ap).data)
    if request.method == 'PUT':
        ser = AirportSerializer(ap, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(ser.data)
    ap.delete()
    return Response(status=204)


# ---------------------------------------------------------------------------
# Prompts
# ---------------------------------------------------------------------------

@api_view(['GET', 'POST'])
def prompt_list(request):
    if request.method == 'GET':
        return Response(PromptSerializer(Prompt.objects.all(), many=True).data)
    ser = PromptSerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    prompt = ser.save(created_by=request.user if request.user.is_authenticated else None)
    return Response(PromptSerializer(prompt).data, status=status.HTTP_201_CREATED)


@api_view(['GET', 'PUT', 'DELETE'])
def prompt_detail(request, pk):
    try:
        prompt = Prompt.objects.get(pk=pk)
    except Prompt.DoesNotExist:
        return Response({'error': 'Prompt not found.'}, status=404)
    if request.method == 'GET':
        return Response(PromptSerializer(prompt).data)
    if request.method == 'PUT':
        ser = PromptSerializer(prompt, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(ser.data)
    prompt.delete()
    return Response(status=204)


@api_view(['GET', 'POST'])
def prompt_versions(request, pk):
    try:
        prompt = Prompt.objects.get(pk=pk)
    except Prompt.DoesNotExist:
        return Response({'error': 'Prompt not found.'}, status=404)

    if request.method == 'GET':
        return Response(PromptVersionSerializer(prompt.versions.all(), many=True).data)

    data = dict(request.data)
    data['prompt'] = prompt.pk
    next_version = (prompt.versions.order_by('-version').first().version + 1) if prompt.versions.exists() else 1
    data['version'] = data.get('version', next_version)
    ser = PromptVersionSerializer(data=data)
    ser.is_valid(raise_exception=True)
    pv = ser.save(created_by=request.user if request.user.is_authenticated else None)
    return Response(PromptVersionSerializer(pv).data, status=status.HTTP_201_CREATED)


@api_view(['POST'])
def prompt_version_activate(request, pk, version_pk):
    try:
        pv = PromptVersion.objects.get(pk=version_pk, prompt_id=pk)
    except PromptVersion.DoesNotExist:
        return Response({'error': 'Prompt version not found.'}, status=404)
    pv.is_live = True
    pv.save()  # save() handles unsetting siblings
    return Response(PromptVersionSerializer(pv).data)
