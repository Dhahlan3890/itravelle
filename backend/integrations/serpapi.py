"""
SerpApi client — Google Flights + Google Hotels search engines.
https://serpapi.com/google-flights-api
https://serpapi.com/google-hotels-api
"""
import os
from decimal import Decimal

import requests

from . import IntegrationError


SERPAPI_URL = 'https://serpapi.com/search.json'


def is_configured():
    return bool(os.getenv('SERPAPI_KEY'))


def _get(params, timeout=45):
    api_key = os.getenv('SERPAPI_KEY')
    if not api_key:
        raise IntegrationError('SERPAPI_KEY is not configured.', status_code=503, provider='serpapi')
    params = dict(params)
    params['api_key'] = api_key
    try:
        resp = requests.get(SERPAPI_URL, params=params, timeout=timeout)
    except requests.RequestException as e:
        raise IntegrationError(f'SerpApi network error: {e}', provider='serpapi')
    if resp.status_code >= 400:
        raise IntegrationError(
            f'SerpApi returned {resp.status_code}: {resp.text[:500]}',
            status_code=502, provider='serpapi', raw=resp.text,
        )
    try:
        return resp.json()
    except ValueError:
        raise IntegrationError('SerpApi returned invalid JSON.', provider='serpapi', raw=resp.text)


def search_flights(*, origin, destination, departure_date, return_date=None,
                   adults=1, children=0, cabin='economy', currency='USD'):
    """Return a list of flight-draft dicts shaped for api.Service (layer='l1_ai')."""
    # SerpApi travel_class: 1=economy, 2=premium, 3=business, 4=first
    cabin_map = {'economy': 1, 'premium_economy': 2, 'business': 3, 'first': 4}
    params = {
        'engine': 'google_flights',
        'departure_id': origin.upper(),
        'arrival_id': destination.upper(),
        'outbound_date': departure_date,
        'adults': adults,
        'children': children,
        'currency': currency,
        'travel_class': cabin_map.get(cabin, 1),
        'type': '2' if not return_date else '1',  # 1=round-trip, 2=one-way
        'hl': 'en',
    }
    if return_date:
        params['return_date'] = return_date

    data = _get(params)

    results = []
    for bucket_name in ('best_flights', 'other_flights'):
        for flight in data.get(bucket_name, []) or []:
            legs = []
            for seg in flight.get('flights', []) or []:
                legs.append({
                    'from': (seg.get('departure_airport') or {}).get('id', ''),
                    'to': (seg.get('arrival_airport') or {}).get('id', ''),
                    'depart': (seg.get('departure_airport') or {}).get('time', ''),
                    'arrive': (seg.get('arrival_airport') or {}).get('time', ''),
                    'flight_no': seg.get('flight_number', ''),
                    'airline': seg.get('airline', ''),
                    'aircraft': seg.get('airplane', ''),
                    'cabin': seg.get('travel_class', cabin),
                    'duration_min': seg.get('duration', 0),
                })
            price = flight.get('price')
            carrier = (flight.get('flights') or [{}])[0].get('airline', 'Airline')
            results.append({
                'service_type': 'flight',
                'layer': 'l1_ai',
                'ai_generated': True,
                'source': 'serpapi',
                'source_ref': flight.get('booking_token', ''),
                'title': f"{origin.upper()} → {destination.upper()} ({carrier})",
                'supplier_name': carrier,
                'legs': legs,
                'pax_adults': adults,
                'pax_children': children,
                'cost_unit': str(Decimal(str(price))) if price is not None else '0',
                'cost_quantity': str(adults + children or 1),
                'start_date': departure_date,
                'end_date': return_date or departure_date,
                'raw_response': flight,
            })
    return {'bucket': bucket_name, 'count': len(results), 'results': results, 'search_metadata': data.get('search_metadata', {})}


def search_hotels(*, query, check_in, check_out, adults=2, children=0, currency='USD'):
    """Return a list of hotel-draft dicts shaped for api.Service (layer='l1_ai')."""
    params = {
        'engine': 'google_hotels',
        'q': query,
        'check_in_date': check_in,
        'check_out_date': check_out,
        'adults': adults,
        'children': children,
        'currency': currency,
        'hl': 'en',
    }
    data = _get(params)

    nights = 1
    try:
        from datetime import date as _date
        ci = _date.fromisoformat(check_in)
        co = _date.fromisoformat(check_out)
        nights = max((co - ci).days, 1)
    except Exception:
        pass

    results = []
    for prop in data.get('properties', []) or []:
        rate = prop.get('rate_per_night', {}) or {}
        total = prop.get('total_rate', {}) or {}
        cost_unit = rate.get('extracted_lowest') or total.get('extracted_lowest') or 0
        results.append({
            'service_type': 'hotel',
            'layer': 'l1_ai',
            'ai_generated': True,
            'source': 'serpapi',
            'source_ref': prop.get('property_token', ''),
            'title': prop.get('name', 'Hotel'),
            'supplier_name': prop.get('name', ''),
            'details': {
                'hotel_name': prop.get('name', ''),
                'city': query,
                'check_in': check_in,
                'check_out': check_out,
                'nights': nights,
                'rating': prop.get('overall_rating'),
                'reviews': prop.get('reviews'),
                'images': [i.get('thumbnail') for i in (prop.get('images') or [])[:5]],
                'amenities': prop.get('amenities', []),
            },
            'pax_adults': adults,
            'pax_children': children,
            'cost_unit': str(Decimal(str(cost_unit))) if cost_unit else '0',
            'cost_quantity': str(nights),
            'start_date': check_in,
            'end_date': check_out,
            'raw_response': prop,
        })
    return {'count': len(results), 'results': results, 'search_metadata': data.get('search_metadata', {})}
