"""
Phase 6 — Admin & Ops endpoints.

Platform-staff-only aggregate dashboard, organization management, user
approval, prompt test runs, and FX batch refresh.
"""
from datetime import timedelta
from decimal import Decimal

from django.db.models import Count, Sum, Q
from django.utils import timezone

from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status

from accounts.models import Organization, User, Invitation
from accounts.serializers import OrganizationSerializer, UserSerializer
from core.models import Currency, ExchangeRate, Prompt, PromptVersion
from core.serializers import PromptVersionSerializer
from crm.models import Client
from api.models import Trip, Service, ManualQuote

from integrations import IntegrationError
from integrations import frankfurter as fx_client
from integrations import gemini as gemini_client

from .permissions import platform_required


# ---------------------------------------------------------------------------
# Dashboard
# ---------------------------------------------------------------------------

@api_view(['GET'])
@platform_required
def dashboard(request):
    """One-shot aggregate snapshot for the super-admin dashboard."""
    now = timezone.now()
    last_30 = now - timedelta(days=30)
    last_7 = now - timedelta(days=7)

    org_counts = Organization.objects.values('org_type').annotate(n=Count('id'))
    orgs_by_type = {row['org_type']: row['n'] for row in org_counts}

    trips_agg = Trip.objects.aggregate(
        total=Count('id'),
        total_cost=Sum('total_cost'),
        total_sell=Sum('total_sell'),
    )
    trips_30d = Trip.objects.filter(created_at__gte=last_30).count()
    trips_7d = Trip.objects.filter(created_at__gte=last_7).count()

    rates_latest = (ExchangeRate.objects
                    .order_by('-effective_date').values_list('effective_date', flat=True).first())
    stale_rates = ExchangeRate.objects.filter(effective_date__lt=(now.date() - timedelta(days=7))).count()

    quotes_agg = ManualQuote.objects.values('status').annotate(n=Count('id'))
    quotes_by_status = {row['status']: row['n'] for row in quotes_agg}

    prompts_total = Prompt.objects.count()
    prompts_active = Prompt.objects.filter(is_active=True).count()
    prompts_with_live = Prompt.objects.filter(versions__is_live=True).distinct().count()

    return Response({
        'generated_at': now.isoformat(),
        'organizations': {
            'total': Organization.objects.count(),
            'active': Organization.objects.filter(is_active=True).count(),
            'by_type': orgs_by_type,
        },
        'users': {
            'total': User.objects.count(),
            'active': User.objects.filter(is_active=True).count(),
            'pending_approval': User.objects.filter(is_approved=False).count(),
        },
        'clients': {
            'total': Client.objects.count(),
        },
        'trips': {
            'total': trips_agg['total'] or 0,
            'created_last_30d': trips_30d,
            'created_last_7d': trips_7d,
            'total_cost': str(trips_agg['total_cost'] or Decimal('0')),
            'total_sell': str(trips_agg['total_sell'] or Decimal('0')),
        },
        'services': {
            'total': Service.objects.count(),
            'ai_generated': Service.objects.filter(ai_generated=True).count(),
        },
        'manual_quotes': {
            'total': ManualQuote.objects.count(),
            'by_status': quotes_by_status,
        },
        'prompts': {
            'total': prompts_total,
            'active': prompts_active,
            'with_live_version': prompts_with_live,
        },
        'fx': {
            'currencies': Currency.objects.count(),
            'rates_total': ExchangeRate.objects.count(),
            'latest_effective_date': rates_latest.isoformat() if rates_latest else None,
            'stale_rates_over_7d': stale_rates,
        },
        'integrations': {
            'gemini_configured': gemini_client.is_configured(),
            'fx_configured': fx_client.is_configured(),
        },
        'pending_invitations': Invitation.objects.filter(accepted=False).count(),
    })


# ---------------------------------------------------------------------------
# Organization management (platform staff only)
# ---------------------------------------------------------------------------

@api_view(['GET'])
@platform_required
def org_list(request):
    qs = Organization.objects.all()
    status_f = request.query_params.get('status')
    org_type = request.query_params.get('type')
    q = request.query_params.get('q')
    if status_f == 'active':
        qs = qs.filter(is_active=True)
    elif status_f == 'inactive':
        qs = qs.filter(is_active=False)
    if org_type:
        qs = qs.filter(org_type=org_type)
    if q:
        qs = qs.filter(Q(name__icontains=q) | Q(slug__icontains=q) | Q(email__icontains=q))
    return Response(OrganizationSerializer(qs, many=True).data)


@api_view(['POST'])
@platform_required
def org_activate(request, pk):
    try:
        org = Organization.objects.get(pk=pk)
    except Organization.DoesNotExist:
        return Response({'error': 'Organization not found.'}, status=404)
    org.is_active = True
    org.save(update_fields=['is_active'])
    return Response(OrganizationSerializer(org).data)


@api_view(['POST'])
@platform_required
def org_deactivate(request, pk):
    try:
        org = Organization.objects.get(pk=pk)
    except Organization.DoesNotExist:
        return Response({'error': 'Organization not found.'}, status=404)
    org.is_active = False
    org.save(update_fields=['is_active'])
    return Response(OrganizationSerializer(org).data)


@api_view(['POST'])
@platform_required
def org_features(request, pk):
    """Merge feature flags into org.features dict. Body: {"features": {...}}"""
    try:
        org = Organization.objects.get(pk=pk)
    except Organization.DoesNotExist:
        return Response({'error': 'Organization not found.'}, status=404)
    payload = request.data.get('features')
    if not isinstance(payload, dict):
        return Response({'error': 'features must be an object.'}, status=400)
    org.features = {**(org.features or {}), **payload}
    org.save(update_fields=['features'])
    return Response(OrganizationSerializer(org).data)


# ---------------------------------------------------------------------------
# User approval (platform staff only)
# ---------------------------------------------------------------------------

@api_view(['GET'])
@platform_required
def pending_users(request):
    qs = User.objects.filter(is_approved=False).order_by('-created_at')
    return Response(UserSerializer(qs, many=True).data)


@api_view(['POST'])
@platform_required
def approve_user(request, pk):
    try:
        u = User.objects.get(pk=pk)
    except User.DoesNotExist:
        return Response({'error': 'User not found.'}, status=404)
    u.is_approved = True
    u.is_active = True
    u.save(update_fields=['is_approved', 'is_active'])
    return Response(UserSerializer(u).data)


@api_view(['POST'])
@platform_required
def suspend_user(request, pk):
    try:
        u = User.objects.get(pk=pk)
    except User.DoesNotExist:
        return Response({'error': 'User not found.'}, status=404)
    u.is_active = False
    u.save(update_fields=['is_active'])
    return Response(UserSerializer(u).data)


# ---------------------------------------------------------------------------
# Prompt test-run
# ---------------------------------------------------------------------------

def _substitute(body, variables):
    out = body
    for k, v in (variables or {}).items():
        out = out.replace('{{' + k + '}}', str(v))
    return out


@api_view(['POST'])
def prompt_test_run(request, pk):
    """
    POST /api/ops/prompts/<pk>/test/
    Body: { "version": <id?>, "variables": {...}, "temperature": 0.2 }
    Runs the chosen PromptVersion (defaults to live) against Gemini with the
    supplied variables and returns the raw text response — no DB writes.
    """
    try:
        prompt = Prompt.objects.get(pk=pk)
    except Prompt.DoesNotExist:
        return Response({'error': 'Prompt not found.'}, status=404)

    version_id = request.data.get('version')
    if version_id:
        try:
            pv = prompt.versions.get(pk=version_id)
        except PromptVersion.DoesNotExist:
            return Response({'error': 'Prompt version not found.'}, status=404)
    else:
        pv = prompt.live_version
        if pv is None:
            return Response({'error': 'Prompt has no live version.'}, status=400)

    variables = request.data.get('variables') or {}
    temperature = float(request.data.get('temperature', 0.2))

    filled = _substitute(pv.body, variables)

    if not gemini_client.is_configured():
        return Response({
            'ok': False,
            'error': 'GEMINI_API_KEY is not configured.',
            'rendered_prompt': filled,
            'version': PromptVersionSerializer(pv).data,
        }, status=503)

    try:
        text = gemini_client.generate(
            filled,
            model=prompt.model or None,
            temperature=temperature,
        )
    except IntegrationError as e:
        return Response({
            'ok': False,
            'error': e.message,
            'provider': e.provider,
            'rendered_prompt': filled,
            'version': PromptVersionSerializer(pv).data,
        }, status=e.status_code)

    parsed = gemini_client._extract_json(text)
    return Response({
        'ok': True,
        'prompt_key': prompt.key,
        'version': PromptVersionSerializer(pv).data,
        'rendered_prompt': filled,
        'response_text': text,
        'response_json': parsed,
    })


# ---------------------------------------------------------------------------
# FX batch refresh
# ---------------------------------------------------------------------------

@api_view(['POST'])
def fx_batch_refresh(request):
    """
    POST /api/ops/fx/refresh/
    Body: { "pairs": [["USD","LKR"], ["USD","EUR"], ...] }
         or { "base": "USD", "targets": ["LKR","EUR","GBP"] }

    Fetches each pair via Frankfurter (open.er-api fallback) and upserts
    core.ExchangeRate rows. Returns per-pair status.
    """
    pairs = request.data.get('pairs')
    if not pairs:
        base = request.data.get('base')
        targets = request.data.get('targets') or []
        if not base or not targets:
            return Response({'error': 'Provide pairs=[[from,to],...] or base+targets.'},
                            status=400)
        pairs = [[base, t] for t in targets]

    results = []
    for pair in pairs:
        if not isinstance(pair, (list, tuple)) or len(pair) != 2:
            results.append({'pair': pair, 'ok': False, 'error': 'invalid pair'})
            continue
        frm, to = pair[0], pair[1]
        try:
            obj, created, raw = fx_client.fetch_and_save(frm, to)
            eff = obj.effective_date
            eff_iso = eff.isoformat() if hasattr(eff, 'isoformat') else str(eff)
            results.append({
                'pair': [frm.upper(), to.upper()],
                'ok': True,
                'rate': str(obj.rate),
                'effective_date': eff_iso,
                'source': obj.source,
                'created': created,
            })
        except IntegrationError as e:
            results.append({
                'pair': [frm, to],
                'ok': False,
                'error': e.message,
                'provider': e.provider,
            })

    ok_count = sum(1 for r in results if r.get('ok'))
    return Response({
        'total': len(results),
        'ok': ok_count,
        'failed': len(results) - ok_count,
        'results': results,
    })
