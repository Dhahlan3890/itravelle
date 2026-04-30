from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status

from .models import Client, SubClient, Requestor
from .serializers import (
    ClientListSerializer, ClientDetailSerializer,
    SubClientSerializer, RequestorSerializer,
)


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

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


# ---------------------------------------------------------------------------
# Clients
# ---------------------------------------------------------------------------

@api_view(['GET', 'POST'])
def client_list(request):
    qs = _org_scope(Client.objects.all(), request.user)

    if request.method == 'GET':
        q = request.query_params.get('q')
        status_f = request.query_params.get('status')
        client_type = request.query_params.get('type')
        if status_f:
            qs = qs.filter(status=status_f)
        if client_type:
            qs = qs.filter(client_type=client_type)
        if q:
            qs = qs.filter(name__icontains=q) | qs.filter(code__icontains=q) | qs.filter(email__icontains=q)
        return Response(ClientListSerializer(qs, many=True).data)

    data = _inject_org(dict(request.data), request.user)
    ser = ClientDetailSerializer(data=data)
    ser.is_valid(raise_exception=True)
    client = ser.save()
    return Response(ClientDetailSerializer(client).data, status=status.HTTP_201_CREATED)


@api_view(['GET', 'PUT', 'DELETE'])
def client_detail(request, pk):
    try:
        client = _org_scope(Client.objects.all(), request.user).get(pk=pk)
    except Client.DoesNotExist:
        return Response({'error': 'Client not found.'}, status=404)

    if request.method == 'GET':
        return Response(ClientDetailSerializer(client).data)
    if request.method == 'PUT':
        ser = ClientDetailSerializer(client, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(ClientDetailSerializer(client).data)
    client.delete()
    return Response(status=204)


# ---------------------------------------------------------------------------
# SubClients
# ---------------------------------------------------------------------------

@api_view(['GET', 'POST'])
def client_sub_clients(request, pk):
    try:
        client = _org_scope(Client.objects.all(), request.user).get(pk=pk)
    except Client.DoesNotExist:
        return Response({'error': 'Client not found.'}, status=404)

    if request.method == 'GET':
        return Response(SubClientSerializer(client.sub_clients.all(), many=True).data)

    data = dict(request.data)
    data['client'] = client.pk
    ser = SubClientSerializer(data=data)
    ser.is_valid(raise_exception=True)
    sub = ser.save()
    return Response(SubClientSerializer(sub).data, status=status.HTTP_201_CREATED)


@api_view(['GET', 'PUT', 'DELETE'])
def sub_client_detail(request, pk):
    try:
        sub = SubClient.objects.select_related('client').get(pk=pk)
    except SubClient.DoesNotExist:
        return Response({'error': 'SubClient not found.'}, status=404)

    # Enforce org scope via parent client
    if not _org_scope(Client.objects.all(), request.user).filter(pk=sub.client_id).exists():
        return Response({'error': 'SubClient not found.'}, status=404)

    if request.method == 'GET':
        return Response(SubClientSerializer(sub).data)
    if request.method == 'PUT':
        ser = SubClientSerializer(sub, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(SubClientSerializer(sub).data)
    sub.delete()
    return Response(status=204)


# ---------------------------------------------------------------------------
# Requestors
# ---------------------------------------------------------------------------

@api_view(['GET', 'POST'])
def requestor_list(request):
    qs = _org_scope(Requestor.objects.all(), request.user)
    if request.method == 'GET':
        q = request.query_params.get('q')
        client = request.query_params.get('client')
        sub_client = request.query_params.get('sub_client')
        if client:
            qs = qs.filter(clients__pk=client)
        if sub_client:
            qs = qs.filter(sub_clients__pk=sub_client)
        if q:
            qs = qs.filter(first_name__icontains=q) | qs.filter(last_name__icontains=q) | qs.filter(email__icontains=q)
        return Response(RequestorSerializer(qs.distinct(), many=True).data)

    data = _inject_org(dict(request.data), request.user)
    ser = RequestorSerializer(data=data)
    ser.is_valid(raise_exception=True)
    req = ser.save()
    return Response(RequestorSerializer(req).data, status=status.HTTP_201_CREATED)


@api_view(['GET', 'PUT', 'DELETE'])
def requestor_detail(request, pk):
    try:
        req = _org_scope(Requestor.objects.all(), request.user).get(pk=pk)
    except Requestor.DoesNotExist:
        return Response({'error': 'Requestor not found.'}, status=404)

    if request.method == 'GET':
        return Response(RequestorSerializer(req).data)
    if request.method == 'PUT':
        ser = RequestorSerializer(req, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(RequestorSerializer(req).data)
    req.delete()
    return Response(status=204)


@api_view(['POST'])
def requestor_attach(request, pk):
    """Attach a requestor to a client and/or sub_client. Body: {client?, sub_client?}"""
    try:
        req = _org_scope(Requestor.objects.all(), request.user).get(pk=pk)
    except Requestor.DoesNotExist:
        return Response({'error': 'Requestor not found.'}, status=404)

    client_id = request.data.get('client')
    sub_client_id = request.data.get('sub_client')
    if not client_id and not sub_client_id:
        return Response({'error': 'Provide client and/or sub_client.'}, status=400)

    if client_id:
        try:
            client = _org_scope(Client.objects.all(), request.user).get(pk=client_id)
        except Client.DoesNotExist:
            return Response({'error': 'Client not found.'}, status=404)
        req.clients.add(client)
    if sub_client_id:
        try:
            sub = SubClient.objects.get(pk=sub_client_id)
        except SubClient.DoesNotExist:
            return Response({'error': 'SubClient not found.'}, status=404)
        if not _org_scope(Client.objects.all(), request.user).filter(pk=sub.client_id).exists():
            return Response({'error': 'SubClient not found.'}, status=404)
        req.sub_clients.add(sub)

    return Response(RequestorSerializer(req).data)
