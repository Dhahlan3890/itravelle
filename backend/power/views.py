from rest_framework.decorators import api_view, parser_classes
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.response import Response
from rest_framework import status

from django.contrib.contenttypes.models import ContentType

from .models import CustomFieldDefinition, CustomFieldValue, Attachment, SavedView
from .serializers import (
    CustomFieldDefinitionSerializer, CustomFieldValueSerializer,
    AttachmentSerializer, SavedViewSerializer,
)


# ---------------------------------------------------------------------------
# Helpers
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


def _resolve_target(value):
    """Resolve 'app_label.model' or numeric pk into a ContentType instance."""
    if value is None:
        return None
    if isinstance(value, int) or (isinstance(value, str) and value.isdigit()):
        try:
            return ContentType.objects.get(pk=int(value))
        except ContentType.DoesNotExist:
            return None
    if isinstance(value, str) and '.' in value:
        app_label, model = value.split('.', 1)
        try:
            return ContentType.objects.get(app_label=app_label, model=model)
        except ContentType.DoesNotExist:
            return None
    return None


# ---------------------------------------------------------------------------
# Custom Field Definitions
# ---------------------------------------------------------------------------

@api_view(['GET', 'POST'])
def definition_list(request):
    qs = _org_scope(CustomFieldDefinition.objects.all(), request.user)

    if request.method == 'GET':
        target = request.query_params.get('target')
        active = request.query_params.get('active')
        if target:
            ct = _resolve_target(target)
            if ct is None:
                return Response({'error': f"Unknown target '{target}'."}, status=400)
            qs = qs.filter(target_content_type=ct)
        if active in ('1', 'true', 'True'):
            qs = qs.filter(is_active=True)
        return Response(CustomFieldDefinitionSerializer(qs, many=True).data)

    data = _inject_org(dict(request.data), request.user)
    ser = CustomFieldDefinitionSerializer(data=data)
    ser.is_valid(raise_exception=True)
    obj = ser.save()
    return Response(CustomFieldDefinitionSerializer(obj).data, status=status.HTTP_201_CREATED)


@api_view(['GET', 'PUT', 'DELETE'])
def definition_detail(request, pk):
    try:
        obj = _org_scope(CustomFieldDefinition.objects.all(), request.user).get(pk=pk)
    except CustomFieldDefinition.DoesNotExist:
        return Response({'error': 'Definition not found.'}, status=404)

    if request.method == 'GET':
        return Response(CustomFieldDefinitionSerializer(obj).data)
    if request.method == 'PUT':
        ser = CustomFieldDefinitionSerializer(obj, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(CustomFieldDefinitionSerializer(obj).data)
    obj.delete()
    return Response(status=204)


# ---------------------------------------------------------------------------
# Custom Field Values — list / upsert per target row
# ---------------------------------------------------------------------------

@api_view(['GET', 'POST'])
def target_values(request, target, object_id):
    """
    GET  /api/power/values/<target>/<object_id>/    → all values for that row
    POST /api/power/values/<target>/<object_id>/    → upsert one value
         body: { definition_key | definition_id, value }
    """
    ct = _resolve_target(target)
    if ct is None:
        return Response({'error': f"Unknown target '{target}'."}, status=400)

    if request.method == 'GET':
        qs = CustomFieldValue.objects.filter(content_type=ct, object_id=object_id).select_related('definition')
        defs = _org_scope(CustomFieldDefinition.objects.all(), request.user)
        qs = qs.filter(definition__in=defs)
        return Response(CustomFieldValueSerializer(qs, many=True).data)

    # POST — upsert
    defn = None
    if 'definition_id' in request.data:
        try:
            defn = _org_scope(CustomFieldDefinition.objects.all(), request.user).get(pk=request.data['definition_id'])
        except CustomFieldDefinition.DoesNotExist:
            return Response({'error': 'Definition not found.'}, status=404)
    elif 'definition_key' in request.data:
        try:
            defn = _org_scope(CustomFieldDefinition.objects.all(), request.user).get(
                key=request.data['definition_key'],
                target_content_type=ct,
            )
        except CustomFieldDefinition.DoesNotExist:
            return Response({'error': 'Definition not found.'}, status=404)
    else:
        return Response({'error': 'Provide definition_id or definition_key.'}, status=400)

    if defn.target_content_type_id != ct.id:
        return Response({'error': 'Definition target does not match URL target.'}, status=400)

    raw = request.data.get('value', None)
    cfv, _ = CustomFieldValue.objects.get_or_create(
        definition=defn, content_type=ct, object_id=object_id,
    )
    cfv.set_value(raw)
    cfv.save()
    return Response(CustomFieldValueSerializer(cfv).data)


@api_view(['DELETE'])
def value_detail(request, pk):
    defs = _org_scope(CustomFieldDefinition.objects.all(), request.user)
    try:
        cfv = CustomFieldValue.objects.select_related('definition').get(pk=pk, definition__in=defs)
    except CustomFieldValue.DoesNotExist:
        return Response({'error': 'Value not found.'}, status=404)
    cfv.delete()
    return Response(status=204)


# ---------------------------------------------------------------------------
# Attachments
# ---------------------------------------------------------------------------

@api_view(['GET', 'POST'])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def attachment_list(request):
    qs = _org_scope(Attachment.objects.all(), request.user)

    if request.method == 'GET':
        target = request.query_params.get('target')
        object_id = request.query_params.get('object_id')
        if target:
            ct = _resolve_target(target)
            if ct is None:
                return Response({'error': f"Unknown target '{target}'."}, status=400)
            qs = qs.filter(content_type=ct)
        if object_id:
            qs = qs.filter(object_id=object_id)
        return Response(AttachmentSerializer(qs, many=True, context={'request': request}).data)

    # POST — accept multipart
    data = request.data
    target = data.get('target')
    ct = _resolve_target(target)
    if ct is None:
        return Response({'error': f"Unknown target '{target}'."}, status=400)

    f = request.FILES.get('file')
    if not f:
        return Response({'error': 'file is required.'}, status=400)

    obj_id = data.get('object_id')
    if not obj_id:
        return Response({'error': 'object_id is required.'}, status=400)

    title = data.get('title', '') or ''
    description = data.get('description', '') or ''

    org_id = None
    if request.user.is_authenticated and request.user.organization_id:
        org_id = request.user.organization_id
    else:
        raw_org = data.get('organization')
        org_id = int(raw_org) if raw_org else None

    if not org_id:
        return Response({'error': 'organization could not be determined.'}, status=400)

    att = Attachment.objects.create(
        organization_id=org_id,
        uploaded_by=request.user if request.user.is_authenticated else None,
        content_type=ct,
        object_id=int(obj_id),
        file=f,
        filename=f.name,
        mime_type=getattr(f, 'content_type', '') or '',
        size_bytes=f.size,
        title=title,
        description=description,
    )
    return Response(
        AttachmentSerializer(att, context={'request': request}).data,
        status=status.HTTP_201_CREATED,
    )


@api_view(['GET', 'DELETE'])
def attachment_detail(request, pk):
    try:
        att = _org_scope(Attachment.objects.all(), request.user).get(pk=pk)
    except Attachment.DoesNotExist:
        return Response({'error': 'Attachment not found.'}, status=404)

    if request.method == 'GET':
        return Response(AttachmentSerializer(att, context={'request': request}).data)

    try:
        att.file.delete(save=False)
    except Exception:
        pass
    att.delete()
    return Response(status=204)


# ---------------------------------------------------------------------------
# Saved Views
# ---------------------------------------------------------------------------

@api_view(['GET', 'POST'])
def saved_view_list(request):
    qs = _org_scope(SavedView.objects.all(), request.user)

    if request.method == 'GET':
        target = request.query_params.get('target')
        mine = request.query_params.get('mine')
        if target:
            ct = _resolve_target(target)
            if ct is None:
                return Response({'error': f"Unknown target '{target}'."}, status=400)
            qs = qs.filter(target_content_type=ct)
        if mine in ('1', 'true', 'True') and request.user.is_authenticated:
            qs = qs.filter(owner=request.user)
        return Response(SavedViewSerializer(qs, many=True).data)

    data = _inject_org(dict(request.data), request.user)
    if 'owner' not in data and request.user.is_authenticated:
        data['owner'] = request.user.id
    ser = SavedViewSerializer(data=data)
    ser.is_valid(raise_exception=True)
    obj = ser.save()

    if obj.is_default:
        SavedView.objects.filter(
            organization=obj.organization,
            owner=obj.owner,
            target_content_type=obj.target_content_type,
            is_default=True,
        ).exclude(pk=obj.pk).update(is_default=False)

    return Response(SavedViewSerializer(obj).data, status=status.HTTP_201_CREATED)


@api_view(['GET', 'PUT', 'DELETE'])
def saved_view_detail(request, pk):
    try:
        obj = _org_scope(SavedView.objects.all(), request.user).get(pk=pk)
    except SavedView.DoesNotExist:
        return Response({'error': 'Saved view not found.'}, status=404)

    if request.method == 'GET':
        return Response(SavedViewSerializer(obj).data)
    if request.method == 'PUT':
        ser = SavedViewSerializer(obj, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        ser.save()
        if obj.is_default:
            SavedView.objects.filter(
                organization=obj.organization,
                owner=obj.owner,
                target_content_type=obj.target_content_type,
                is_default=True,
            ).exclude(pk=obj.pk).update(is_default=False)
        return Response(SavedViewSerializer(obj).data)
    obj.delete()
    return Response(status=204)
