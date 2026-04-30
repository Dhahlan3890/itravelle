from django.core.management.base import BaseCommand
from accounts.models import Organization, User


class Command(BaseCommand):
    help = 'Seed initial data: Luxury Explorers platform org + super admin user'

    def handle(self, *args, **kwargs):
        # Create platform org
        org, org_created = Organization.objects.get_or_create(
            slug='luxury-explorers',
            defaults={
                'name': 'Luxury Explorers',
                'org_type': 'platform',
                'is_active': True,
                'features': {
                    'ai_quotes': True,
                    'manual_quotes': True,
                    'amadeus': True,
                },
            }
        )
        if org_created:
            self.stdout.write(self.style.SUCCESS('Created organization: Luxury Explorers'))
        else:
            self.stdout.write('Organization already exists: Luxury Explorers')

        # Create super admin user
        if not User.objects.filter(username='admin').exists():
            user = User.objects.create_superuser(
                username='admin',
                email='admin@luxuryexplorers.com',
                password='Itravelle!2026#Dev',
                first_name='Super',
                last_name='Admin',
                organization=org,
                role='owner',
                is_approved=True,
            )
            self.stdout.write(self.style.SUCCESS('Created super admin: admin / Itravelle!2026#Dev'))
        else:
            self.stdout.write('Super admin already exists: admin')

        # ------------------------------------------------------------------
        # Demo supplier + client accounts (for role-based quick-login tiles)
        # ------------------------------------------------------------------
        demo = [
            ('supplier', 'Oceanic Hotels (Demo Supplier)', 'supplier-demo', 'supplier_demo', 'supplier@demo.itravelle.com'),
            ('client',   'Globe Trotters Ltd (Demo Client)', 'client-demo',   'client_demo',   'client@demo.itravelle.com'),
        ]
        demo_password = 'Itravelle!2026#Dev'
        for org_type, org_name, org_slug, username, email in demo:
            o, created = Organization.objects.get_or_create(
                slug=org_slug,
                defaults={'name': org_name, 'org_type': org_type, 'is_active': True},
            )
            if created:
                self.stdout.write(self.style.SUCCESS(f'Created {org_type} org: {org_name}'))
            if not User.objects.filter(username=username).exists():
                User.objects.create_user(
                    username=username,
                    email=email,
                    password=demo_password,
                    first_name=org_type.title(),
                    last_name='Demo',
                    organization=o,
                    role='owner',
                    is_approved=True,
                )
                self.stdout.write(self.style.SUCCESS(f'Created {org_type} demo user: {username} / {demo_password}'))
            else:
                self.stdout.write(f'{org_type.title()} demo user already exists: {username}')

        self.stdout.write(self.style.SUCCESS('\nSeed complete.'))
        self.stdout.write('  admin        / Itravelle!2026#Dev')
        self.stdout.write('  supplier_demo / Itravelle!2026#Dev')
        self.stdout.write('  client_demo   / Itravelle!2026#Dev')
