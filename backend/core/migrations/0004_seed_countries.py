"""Seed a useful baseline of countries with region + currency."""
from django.db import migrations


# (code, name, region, currency_code) — covers the common set the Countries
# page is expected to ship with. Region groupings follow standard travel-trade
# conventions (not strict UN M.49).
SEED = [
    ('AE', 'United Arab Emirates', 'Middle East', 'AED'),
    ('AL', 'Albania', 'Southeastern Europe', 'ALL'),
    ('AM', 'Armenia', 'Eastern Europe', 'AMD'),
    ('AR', 'Argentina', 'South America', 'ARS'),
    ('AT', 'Austria', 'Western Europe', 'EUR'),
    ('AU', 'Australia', 'Australasia', 'AUD'),
    ('AW', 'Aruba', 'Carribean', 'AWG'),
    ('AZ', 'Azerbaijan', 'Eastern Europe', 'AZN'),
    ('AD', 'Andorra', 'Southern Europe', 'EUR'),
    ('AG', 'Antigua and Barbuda', 'Carribean', 'XCD'),
    ('AI', 'Anguilla', 'Carribean', 'XCD'),
    ('DZ', 'Algeria', 'North Africa', 'DZD'),
    ('BA', 'Bosnia and Herzegovina', 'Southeastern Europe', 'BAM'),
    ('BB', 'Barbados', 'Carribean', 'BBD'),
    ('BD', 'Bangladesh', 'South Asia', 'BDT'),
    ('BE', 'Belgium', 'Western Europe', 'EUR'),
    ('BG', 'Bulgaria', 'Southeastern Europe', 'BGN'),
    ('BH', 'Bahrain', 'Middle East', 'BHD'),
    ('BR', 'Brazil', 'South America', 'BRL'),
    ('BS', 'Bahamas', 'Carribean', 'BSD'),
    ('BT', 'Bhutan', 'South Asia', 'BTN'),
    ('BW', 'Botswana', 'Southern Africa', 'BWP'),
    ('CA', 'Canada', 'North America', 'CAD'),
    ('CH', 'Switzerland', 'Western Europe', 'CHF'),
    ('CI', 'Côte d\'Ivoire', 'West Africa', 'XOF'),
    ('CL', 'Chile', 'South America', 'CLP'),
    ('CN', 'China', 'East Asia', 'CNY'),
    ('CO', 'Colombia', 'South America', 'COP'),
    ('CR', 'Costa Rica', 'Central America', 'CRC'),
    ('CY', 'Cyprus', 'Southern Europe', 'EUR'),
    ('CZ', 'Czech Republic', 'Eastern Europe', 'CZK'),
    ('DE', 'Germany', 'Western Europe', 'EUR'),
    ('DK', 'Denmark', 'Northern Europe', 'DKK'),
    ('DO', 'Dominican Republic', 'Carribean', 'DOP'),
    ('EC', 'Ecuador', 'South America', 'USD'),
    ('EE', 'Estonia', 'Northern Europe', 'EUR'),
    ('EG', 'Egypt', 'North Africa', 'EGP'),
    ('ES', 'Spain', 'Southern Europe', 'EUR'),
    ('ET', 'Ethiopia', 'East Africa', 'ETB'),
    ('FI', 'Finland', 'Northern Europe', 'EUR'),
    ('FJ', 'Fiji', 'Oceania', 'FJD'),
    ('FR', 'France', 'Western Europe', 'EUR'),
    ('GB', 'United Kingdom', 'Northern Europe', 'GBP'),
    ('GE', 'Georgia', 'Eastern Europe', 'GEL'),
    ('GH', 'Ghana', 'West Africa', 'GHS'),
    ('GR', 'Greece', 'Southern Europe', 'EUR'),
    ('HK', 'Hong Kong', 'East Asia', 'HKD'),
    ('HR', 'Croatia', 'Southeastern Europe', 'EUR'),
    ('HU', 'Hungary', 'Eastern Europe', 'HUF'),
    ('ID', 'Indonesia', 'Southeast Asia', 'IDR'),
    ('IE', 'Ireland', 'Northern Europe', 'EUR'),
    ('IL', 'Israel', 'Middle East', 'ILS'),
    ('IN', 'India', 'South Asia', 'INR'),
    ('IS', 'Iceland', 'Northern Europe', 'ISK'),
    ('IT', 'Italy', 'Southern Europe', 'EUR'),
    ('JM', 'Jamaica', 'Carribean', 'JMD'),
    ('JO', 'Jordan', 'Middle East', 'JOD'),
    ('JP', 'Japan', 'East Asia', 'JPY'),
    ('KE', 'Kenya', 'East Africa', 'KES'),
    ('KH', 'Cambodia', 'Southeast Asia', 'KHR'),
    ('KR', 'South Korea', 'East Asia', 'KRW'),
    ('KW', 'Kuwait', 'Middle East', 'KWD'),
    ('KZ', 'Kazakhstan', 'Central Asia', 'KZT'),
    ('LK', 'Sri Lanka', 'South Asia', 'LKR'),
    ('LU', 'Luxembourg', 'Western Europe', 'EUR'),
    ('MA', 'Morocco', 'North Africa', 'MAD'),
    ('MC', 'Monaco', 'Western Europe', 'EUR'),
    ('MT', 'Malta', 'Southern Europe', 'EUR'),
    ('MU', 'Mauritius', 'East Africa', 'MUR'),
    ('MV', 'Maldives', 'South Asia', 'MVR'),
    ('MX', 'Mexico', 'North America', 'MXN'),
    ('MY', 'Malaysia', 'Southeast Asia', 'MYR'),
    ('NL', 'Netherlands', 'Western Europe', 'EUR'),
    ('NO', 'Norway', 'Northern Europe', 'NOK'),
    ('NP', 'Nepal', 'South Asia', 'NPR'),
    ('NZ', 'New Zealand', 'Australasia', 'NZD'),
    ('OM', 'Oman', 'Middle East', 'OMR'),
    ('PE', 'Peru', 'South America', 'PEN'),
    ('PH', 'Philippines', 'Southeast Asia', 'PHP'),
    ('PK', 'Pakistan', 'South Asia', 'PKR'),
    ('PL', 'Poland', 'Eastern Europe', 'PLN'),
    ('PT', 'Portugal', 'Southern Europe', 'EUR'),
    ('QA', 'Qatar', 'Middle East', 'QAR'),
    ('RO', 'Romania', 'Eastern Europe', 'RON'),
    ('RU', 'Russia', 'Eastern Europe', 'RUB'),
    ('SA', 'Saudi Arabia', 'Middle East', 'SAR'),
    ('SE', 'Sweden', 'Northern Europe', 'SEK'),
    ('SG', 'Singapore', 'Southeast Asia', 'SGD'),
    ('TH', 'Thailand', 'Southeast Asia', 'THB'),
    ('TN', 'Tunisia', 'North Africa', 'TND'),
    ('TR', 'Turkey', 'Southeastern Europe', 'TRY'),
    ('TW', 'Taiwan', 'East Asia', 'TWD'),
    ('TZ', 'Tanzania', 'East Africa', 'TZS'),
    ('UA', 'Ukraine', 'Eastern Europe', 'UAH'),
    ('UG', 'Uganda', 'East Africa', 'UGX'),
    ('US', 'United States', 'North America', 'USD'),
    ('UY', 'Uruguay', 'South America', 'UYU'),
    ('VN', 'Vietnam', 'Southeast Asia', 'VND'),
    ('ZA', 'South Africa', 'Southern Africa', 'ZAR'),
]


def seed(apps, schema_editor):
    Country = apps.get_model('core', 'Country')
    for code, name, region, ccy in SEED:
        Country.objects.update_or_create(
            code=code,
            defaults={'name': name, 'region': region, 'currency_code': ccy},
        )


def unseed(apps, schema_editor):
    Country = apps.get_model('core', 'Country')
    Country.objects.filter(code__in=[c[0] for c in SEED]).delete()


class Migration(migrations.Migration):
    dependencies = [('core', '0003_country_city')]
    operations = [migrations.RunPython(seed, unseed)]
