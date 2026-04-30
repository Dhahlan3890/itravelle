"""
FX rate fetcher. Tries Frankfurter first (historical + ECB-backed), falls
back to open.er-api.com (keyless, latest-only) when Frankfurter is unreachable.
Both are keyless — no API key needed.
"""
from datetime import date as _date
from decimal import Decimal

import requests

from . import IntegrationError


FRANKFURTER_BASE = 'https://api.frankfurter.dev/v1'
OPEN_ER_API_BASE = 'https://open.er-api.com/v6'


def is_configured():
    return True  # no key required


def _try_frankfurter(from_code, to_code, on_date, timeout):
    path = on_date or 'latest'
    url = f'{FRANKFURTER_BASE}/{path}'
    resp = requests.get(url, params={'base': from_code, 'symbols': to_code}, timeout=timeout)
    resp.raise_for_status()
    data = resp.json()
    rate_val = data['rates'][to_code]
    eff_date = data.get('date', _date.today().isoformat())
    return Decimal(str(rate_val)), eff_date, {**data, '_source': 'frankfurter'}


def _try_open_er_api(from_code, to_code, timeout):
    """Only supports latest rates (no historical)."""
    url = f'{OPEN_ER_API_BASE}/latest/{from_code}'
    resp = requests.get(url, timeout=timeout)
    resp.raise_for_status()
    data = resp.json()
    if data.get('result') != 'success' or to_code not in data.get('rates', {}):
        raise ValueError(f'open.er-api.com has no rate for {from_code}->{to_code}')
    rate_val = data['rates'][to_code]
    # time_last_update_utc like 'Fri, 17 Apr 2026 00:02:31 +0000'
    eff_date = _date.today().isoformat()
    return Decimal(str(rate_val)), eff_date, {**data, '_source': 'open-er-api'}


def fetch_rate(from_code, to_code, *, on_date=None, timeout=15):
    """
    Returns (Decimal rate, iso date string, raw_payload).
    `on_date` 'YYYY-MM-DD' or None (latest). Historical only works via Frankfurter.
    """
    from_code = (from_code or '').upper()
    to_code = (to_code or '').upper()
    if not from_code or not to_code:
        raise IntegrationError('from/to currency codes required.', status_code=400, provider='fx')
    if from_code == to_code:
        return Decimal('1'), (on_date or _date.today().isoformat()), {'base': from_code, 'rates': {to_code: 1}}

    errors = []

    # 1) Frankfurter (supports historical)
    try:
        return _try_frankfurter(from_code, to_code, on_date, timeout)
    except (requests.RequestException, ValueError, KeyError) as e:
        errors.append(f'frankfurter: {e}')

    # 2) open.er-api (latest only — skip if historical date was requested)
    if on_date:
        raise IntegrationError(
            f'Frankfurter unavailable for historical date {on_date}. Errors: {"; ".join(errors)}',
            status_code=502, provider='fx',
        )
    try:
        return _try_open_er_api(from_code, to_code, timeout)
    except (requests.RequestException, ValueError, KeyError) as e:
        errors.append(f'open-er-api: {e}')

    raise IntegrationError(
        f'All FX providers failed: {"; ".join(errors)}',
        status_code=502, provider='fx',
    )


def fetch_and_save(from_code, to_code, *, on_date=None):
    """Fetch and upsert a core.ExchangeRate row. Returns (obj, created, raw)."""
    from core.models import Currency, ExchangeRate  # local import

    rate_val, eff_date, raw = fetch_rate(from_code, to_code, on_date=on_date)
    source_label = raw.get('_source', 'fx')

    from_currency, _ = Currency.objects.get_or_create(
        code=from_code.upper(), defaults={'name': from_code.upper()},
    )
    to_currency, _ = Currency.objects.get_or_create(
        code=to_code.upper(), defaults={'name': to_code.upper()},
    )
    obj, created = ExchangeRate.objects.update_or_create(
        from_currency=from_currency, to_currency=to_currency, effective_date=eff_date,
        defaults={'rate': rate_val, 'source': source_label},
    )
    return obj, created, raw


