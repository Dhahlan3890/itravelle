from rest_framework import serializers
from django.contrib.auth import authenticate
from .models import Organization, User, Invitation


class OrganizationSerializer(serializers.ModelSerializer):
    user_count = serializers.SerializerMethodField()

    class Meta:
        model = Organization
        fields = [
            'id', 'name', 'slug', 'org_type', 'parent_org',
            'is_active', 'features',
            'website', 'address', 'phone', 'email',
            'user_count', 'created_at',
        ]
        read_only_fields = ['slug', 'created_at']

    def get_user_count(self, obj):
        return obj.users.count()


class UserSerializer(serializers.ModelSerializer):
    effective_role = serializers.ReadOnlyField()
    organization_name = serializers.SerializerMethodField()
    org_type = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name',
            'role', 'effective_role', 'phone', 'job_title',
            'organization', 'organization_name', 'org_type',
            'is_approved', 'is_active', 'created_at',
        ]
        read_only_fields = ['effective_role', 'created_at']

    def get_organization_name(self, obj):
        return obj.organization.name if obj.organization else None

    def get_org_type(self, obj):
        return obj.organization.org_type if obj.organization else None


class RegisterSerializer(serializers.Serializer):
    org_name = serializers.CharField(max_length=300)
    org_type = serializers.ChoiceField(choices=['agency', 'supplier', 'client'])
    username = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=6)
    first_name = serializers.CharField(max_length=150, required=False, default='')
    last_name = serializers.CharField(max_length=150, required=False, default='')
    phone = serializers.CharField(max_length=50, required=False, default='')

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError("Username already taken.")
        return value

    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("Email already registered.")
        return value


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(write_only=True)

    def validate(self, data):
        user = authenticate(username=data['username'], password=data['password'])
        if not user:
            raise serializers.ValidationError("Invalid username or password.")
        if not user.is_active:
            raise serializers.ValidationError("Account is disabled.")
        data['user'] = user
        return data


class InvitationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Invitation
        fields = ['id', 'email', 'organization', 'role', 'token', 'accepted', 'created_at']
        read_only_fields = ['token', 'accepted', 'created_at']


class AcceptInviteSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    password = serializers.CharField(write_only=True, min_length=6)
    first_name = serializers.CharField(max_length=150, required=False, default='')
    last_name = serializers.CharField(max_length=150, required=False, default='')

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError("Username already taken.")
        return value


class CreateOrgWithUserSerializer(serializers.Serializer):
    org_name = serializers.CharField(max_length=300)
    org_type = serializers.ChoiceField(choices=['agency', 'supplier', 'client', 'platform'])
    username = serializers.CharField(max_length=150)
    password = serializers.CharField(write_only=True, min_length=6)
    email = serializers.EmailField(required=False, default='')
    first_name = serializers.CharField(max_length=150, required=False, default='')
    last_name = serializers.CharField(max_length=150, required=False, default='')
    phone = serializers.CharField(max_length=50, required=False, default='')

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError("Username already taken.")
        return value
