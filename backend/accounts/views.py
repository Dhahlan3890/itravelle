from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Organization, User, Invitation
from .serializers import (
    RegisterSerializer, LoginSerializer, UserSerializer,
    OrganizationSerializer, InvitationSerializer,
    AcceptInviteSerializer, CreateOrgWithUserSerializer,
)


def get_tokens(user):
    refresh = RefreshToken.for_user(user)
    return {
        'access': str(refresh.access_token),
        'refresh': str(refresh),
    }


# ---------------------------------------------------------------------------
# Auth
# ---------------------------------------------------------------------------

@api_view(['POST'])
@permission_classes([AllowAny])
def register(request):
    ser = RegisterSerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    d = ser.validated_data

    org = Organization.objects.create(
        name=d['org_name'],
        org_type=d['org_type'],
        is_active=False,
        features={'ai_quotes': False, 'manual_quotes': True, 'amadeus': False},
    )
    user = User.objects.create_user(
        username=d['username'],
        email=d['email'],
        password=d['password'],
        first_name=d.get('first_name', ''),
        last_name=d.get('last_name', ''),
        phone=d.get('phone', ''),
        organization=org,
        role='owner',
        is_approved=False,
    )
    return Response({
        'user': UserSerializer(user).data,
        'tokens': get_tokens(user),
        'message': 'Registration successful. Awaiting platform approval.',
    }, status=status.HTTP_201_CREATED)


@api_view(['POST'])
@permission_classes([AllowAny])
def login(request):
    ser = LoginSerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    user = ser.validated_data['user']
    return Response({
        'user': UserSerializer(user).data,
        'tokens': get_tokens(user),
    })


@api_view(['POST'])
@permission_classes([AllowAny])
def refresh_token(request):
    refresh_str = request.data.get('refresh')
    if not refresh_str:
        return Response({'error': 'Refresh token required.'}, status=400)
    try:
        refresh = RefreshToken(refresh_str)
        return Response({'access': str(refresh.access_token)})
    except Exception:
        return Response({'error': 'Invalid or expired refresh token.'}, status=401)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def me(request):
    user = request.user
    org = user.organization
    features = org.features if org else {}
    return Response({
        'user': UserSerializer(user).data,
        'organization': OrganizationSerializer(org).data if org else None,
        'features': features,
    })


# ---------------------------------------------------------------------------
# Invitations
# ---------------------------------------------------------------------------

@api_view(['POST'])
@permission_classes([AllowAny])
def accept_invite(request, token):
    try:
        invitation = Invitation.objects.get(token=token, accepted=False)
    except Invitation.DoesNotExist:
        return Response({'error': 'Invalid or already used invitation.'}, status=404)

    ser = AcceptInviteSerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    d = ser.validated_data

    user = User.objects.create_user(
        username=d['username'],
        password=d['password'],
        email=invitation.email,
        first_name=d.get('first_name', ''),
        last_name=d.get('last_name', ''),
        organization=invitation.organization,
        role=invitation.role,
        is_approved=True,
    )
    invitation.accepted = True
    invitation.save()

    return Response({
        'user': UserSerializer(user).data,
        'tokens': get_tokens(user),
    }, status=status.HTTP_201_CREATED)


# ---------------------------------------------------------------------------
# Organizations
# ---------------------------------------------------------------------------

@api_view(['GET', 'POST'])
def org_list(request):
    if request.method == 'GET':
        if request.user.is_authenticated and request.user.is_platform_staff:
            orgs = Organization.objects.all()
        elif request.user.is_authenticated and request.user.organization:
            own = request.user.organization
            child_ids = list(own.child_orgs.values_list('pk', flat=True))
            orgs = Organization.objects.filter(pk__in=[own.pk] + child_ids)
        else:
            orgs = Organization.objects.none()
        return Response(OrganizationSerializer(orgs, many=True).data)

    ser = OrganizationSerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    org = ser.save()
    return Response(OrganizationSerializer(org).data, status=status.HTTP_201_CREATED)


@api_view(['GET', 'PUT', 'DELETE'])
def org_detail(request, pk):
    try:
        org = Organization.objects.get(pk=pk)
    except Organization.DoesNotExist:
        return Response({'error': 'Organization not found.'}, status=404)

    if request.method == 'GET':
        return Response(OrganizationSerializer(org).data)

    if request.method == 'PUT':
        ser = OrganizationSerializer(org, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(OrganizationSerializer(org).data)

    org.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(['POST'])
def create_org_with_user(request):
    ser = CreateOrgWithUserSerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    d = ser.validated_data

    org = Organization.objects.create(
        name=d['org_name'],
        org_type=d['org_type'],
        is_active=True,
        features={'ai_quotes': True, 'manual_quotes': True, 'amadeus': False},
    )
    user = User.objects.create_user(
        username=d['username'],
        email=d.get('email', ''),
        password=d['password'],
        first_name=d.get('first_name', ''),
        last_name=d.get('last_name', ''),
        phone=d.get('phone', ''),
        organization=org,
        role='owner',
        is_approved=True,
    )
    return Response({
        'organization': OrganizationSerializer(org).data,
        'user': UserSerializer(user).data,
    }, status=status.HTTP_201_CREATED)


# ---------------------------------------------------------------------------
# Org Users
# ---------------------------------------------------------------------------

@api_view(['GET'])
def org_users(request, pk):
    try:
        org = Organization.objects.get(pk=pk)
    except Organization.DoesNotExist:
        return Response({'error': 'Organization not found.'}, status=404)
    return Response(UserSerializer(org.users.all(), many=True).data)


@api_view(['POST'])
def invite_or_create_user(request, pk):
    try:
        org = Organization.objects.get(pk=pk)
    except Organization.DoesNotExist:
        return Response({'error': 'Organization not found.'}, status=404)

    # Direct creation if username + password provided
    if 'username' in request.data and 'password' in request.data:
        user = User.objects.create_user(
            username=request.data['username'],
            email=request.data.get('email', ''),
            password=request.data['password'],
            first_name=request.data.get('first_name', ''),
            last_name=request.data.get('last_name', ''),
            phone=request.data.get('phone', ''),
            organization=org,
            role=request.data.get('role', 'member'),
            is_approved=True,
        )
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)

    # Invitation flow
    email = request.data.get('email')
    if not email:
        return Response({'error': 'Email required for invitation.'}, status=400)

    invitation = Invitation.objects.create(
        email=email,
        organization=org,
        role=request.data.get('role', 'member'),
        created_by=request.user if request.user.is_authenticated else None,
    )
    return Response(InvitationSerializer(invitation).data, status=status.HTTP_201_CREATED)


# ---------------------------------------------------------------------------
# User Management
# ---------------------------------------------------------------------------

@api_view(['GET', 'DELETE'])
def user_detail(request, pk):
    try:
        user = User.objects.get(pk=pk)
    except User.DoesNotExist:
        return Response({'error': 'User not found.'}, status=404)

    if request.method == 'GET':
        return Response(UserSerializer(user).data)

    # Delete protections
    if request.user.is_authenticated:
        if request.user.pk == user.pk:
            return Response({'error': 'Cannot delete yourself.'}, status=400)
        if user.is_super_admin:
            return Response({'error': 'Cannot delete the platform super admin.'}, status=400)

    org = user.organization
    if org:
        if org.users.filter(role='owner').count() == 1 and user.role == 'owner':
            return Response({'error': 'Cannot delete the last owner. Transfer ownership first.'}, status=400)
        if org.users.count() == 1:
            return Response({'error': 'Cannot delete the last user. Delete the organization instead.'}, status=400)

    user.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


# ---------------------------------------------------------------------------
# Health
# ---------------------------------------------------------------------------

@api_view(['GET'])
@permission_classes([AllowAny])
def health(request):
    return Response({'ok': True, 'service': 'iTravelle Engine', 'version': '2.0'})
