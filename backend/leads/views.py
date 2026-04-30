from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status

from .models import Lead, Traveler
from .serializers import LeadSerializer, TravelerSerializer


def _org_scope(qs, user):
    if not user.is_authenticated:
        return qs  # dev: AllowAny
    if getattr(user, 'is_platform_staff', False):
        return qs
    if user.organization_id:
        return qs.filter(organization_id=user.organization_id)
    return qs.none()


def _inject_org(data, user):
    if 'organization' not in data and user.is_authenticated and user.organization_id:
        data['organization'] = user.organization_id
    return data


@api_view(['GET', 'POST'])
def lead_list(request):
    qs = _org_scope(Lead.objects.select_related('client', 'sub_account', 'contact'), request.user)

    if request.method == 'GET':
        q = request.query_params.get('q')
        status_f = request.query_params.get('status')
        if status_f:
            qs = qs.filter(status=status_f)
        if q:
            qs = qs.filter(name__icontains=q) | qs.filter(city__icontains=q) | qs.filter(country__icontains=q)
        return Response(LeadSerializer(qs, many=True).data)

    data = _inject_org(dict(request.data), request.user)
    # Owner defaults to the requesting user
    if 'owner' not in data and request.user.is_authenticated:
        data['owner'] = request.user.id
    ser = LeadSerializer(data=data)
    ser.is_valid(raise_exception=True)
    lead = ser.save()
    return Response(LeadSerializer(lead).data, status=status.HTTP_201_CREATED)


@api_view(['GET', 'PUT', 'PATCH', 'DELETE'])
def lead_detail(request, pk):
    try:
        lead = _org_scope(Lead.objects.all(), request.user).get(pk=pk)
    except Lead.DoesNotExist:
        return Response({'error': 'Lead not found.'}, status=404)

    if request.method == 'GET':
        return Response(LeadSerializer(lead).data)
    if request.method in ('PUT', 'PATCH'):
        ser = LeadSerializer(lead, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(LeadSerializer(lead).data)
    lead.delete()
    return Response(status=204)


@api_view(['GET', 'POST'])
def traveler_list(request):
    """List or create travelers across all leads in the user's organization."""
    qs = Traveler.objects.select_related('lead').filter(
        lead__in=_org_scope(Lead.objects.all(), request.user),
    )

    if request.method == 'GET':
        q = (request.query_params.get('q') or '').strip()
        status_f = request.query_params.get('status')
        mains = request.query_params.get('mains') in ('1', 'true', 'True')
        lead_id = request.query_params.get('lead')

        if status_f:
            qs = qs.filter(status=status_f)
        if mains:
            qs = qs.filter(is_main=True)
        if lead_id:
            qs = qs.filter(lead_id=lead_id)
        if q:
            qs = (qs.filter(first_name__icontains=q)
                  | qs.filter(last_name__icontains=q)
                  | qs.filter(email__icontains=q))
        return Response(TravelerSerializer(qs, many=True).data)

    # POST — must reference a lead in the user's org
    data = dict(request.data)
    lead_id = data.get('lead')
    if lead_id:
        try:
            _org_scope(Lead.objects.all(), request.user).get(pk=lead_id)
        except Lead.DoesNotExist:
            return Response({'error': 'Lead not found.'}, status=404)
    ser = TravelerSerializer(data=data)
    ser.is_valid(raise_exception=True)
    obj = ser.save()
    return Response(TravelerSerializer(obj).data, status=status.HTTP_201_CREATED)


@api_view(['GET', 'PUT', 'PATCH', 'DELETE'])
def traveler_detail(request, pk):
    try:
        obj = Traveler.objects.select_related('lead').filter(
            lead__in=_org_scope(Lead.objects.all(), request.user),
        ).get(pk=pk)
    except Traveler.DoesNotExist:
        return Response({'error': 'Traveler not found.'}, status=404)

    if request.method == 'GET':
        return Response(TravelerSerializer(obj).data)
    if request.method in ('PUT', 'PATCH'):
        ser = TravelerSerializer(obj, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(TravelerSerializer(obj).data)
    obj.delete()
    return Response(status=204)
