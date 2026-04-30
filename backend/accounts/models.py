import uuid
from django.contrib.auth.models import AbstractUser
from django.db import models
from django.utils.text import slugify


class Organization(models.Model):
    ORG_TYPES = [
        ('platform', 'Platform'),
        ('agency', 'Agency'),
        ('supplier', 'Supplier'),
        ('client', 'Client'),
    ]

    name = models.CharField(max_length=300)
    slug = models.SlugField(max_length=100, unique=True)
    org_type = models.CharField(max_length=20, choices=ORG_TYPES)
    parent_org = models.ForeignKey(
        'self', null=True, blank=True,
        on_delete=models.SET_NULL,
        related_name='child_orgs'
    )
    is_active = models.BooleanField(default=False)
    features = models.JSONField(default=dict)

    # Contact info
    logo = models.ImageField(upload_to='org_logos/', null=True, blank=True)
    website = models.URLField(blank=True)
    address = models.TextField(blank=True)
    phone = models.CharField(max_length=50, blank=True)
    email = models.EmailField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return f"{self.name} ({self.org_type})"

    def save(self, *args, **kwargs):
        if not self.slug:
            base_slug = slugify(self.name)
            slug = base_slug
            counter = 1
            while Organization.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f"{base_slug}-{counter}"
                counter += 1
            self.slug = slug
        super().save(*args, **kwargs)


class User(AbstractUser):
    ROLES = [
        ('owner', 'Owner'),
        ('admin', 'Admin'),
        ('member', 'Member'),
        ('viewer', 'Viewer'),
    ]

    organization = models.ForeignKey(
        Organization, null=True, blank=True,
        on_delete=models.SET_NULL,
        related_name='users'
    )
    role = models.CharField(max_length=20, choices=ROLES, default='member')
    phone = models.CharField(max_length=50, blank=True)
    job_title = models.CharField(max_length=200, blank=True)
    avatar = models.ImageField(upload_to='avatars/', null=True, blank=True)
    is_approved = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.username} ({self.effective_role})"

    @property
    def is_super_admin(self):
        return (
            self.organization is not None
            and self.organization.org_type == 'platform'
            and self.role == 'owner'
        )

    @property
    def is_platform_staff(self):
        return self.organization is not None and self.organization.org_type == 'platform'

    @property
    def is_org_admin(self):
        return self.role in ('owner', 'admin')

    @property
    def effective_role(self):
        if self.organization is None:
            return 'unknown'
        return f"{self.organization.org_type}_{self.role}"


class Invitation(models.Model):
    ROLES = [
        ('owner', 'Owner'),
        ('admin', 'Admin'),
        ('member', 'Member'),
        ('viewer', 'Viewer'),
    ]

    email = models.EmailField()
    organization = models.ForeignKey(
        Organization, on_delete=models.CASCADE,
        related_name='invitations'
    )
    role = models.CharField(max_length=20, choices=ROLES, default='member')
    token = models.UUIDField(default=uuid.uuid4, unique=True)
    accepted = models.BooleanField(default=False)
    created_by = models.ForeignKey(
        User, null=True, blank=True,
        on_delete=models.SET_NULL,
        related_name='sent_invitations'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Invite {self.email} -> {self.organization.name} ({self.role})"
