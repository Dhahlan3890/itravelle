from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import serializers as drf_serializers

from .models import AccommodationLineItem


class _Serializer(drf_serializers.ModelSerializer):
    class Meta:
        model = AccommodationLineItem
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


def _org_scope(qs, user):
    if not user.is_authenticated:
        return qs
    if getattr(user, 'is_platform_staff', False):
        return qs
    if user.organization_id:
        return qs.filter(organization_id=user.organization_id)
    return qs.none()


@api_view(['GET', 'POST'])
def line_item_list(request):
    qs = _org_scope(AccommodationLineItem.objects.all(), request.user)
    if request.method == 'GET':
        service_id = request.query_params.get('service')
        if service_id:
            qs = qs.filter(service_id=service_id)
        return Response(_Serializer(qs, many=True).data)

    data = dict(request.data)
    if 'organization' not in data and request.user.is_authenticated and request.user.organization_id:
        data['organization'] = request.user.organization_id
    ser = _Serializer(data=data)
    ser.is_valid(raise_exception=True)
    obj = ser.save()
    return Response(_Serializer(obj).data, status=status.HTTP_201_CREATED)


@api_view(['GET', 'PUT', 'PATCH', 'DELETE'])
def line_item_detail(request, pk):
    try:
        obj = _org_scope(AccommodationLineItem.objects.all(), request.user).get(pk=pk)
    except AccommodationLineItem.DoesNotExist:
        return Response({'error': 'Not found.'}, status=404)

    if request.method == 'GET':
        return Response(_Serializer(obj).data)
    if request.method in ('PUT', 'PATCH'):
        ser = _Serializer(obj, data=request.data, partial=(request.method == 'PATCH'))
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(_Serializer(obj).data)
    obj.delete()
    return Response(status=204)
