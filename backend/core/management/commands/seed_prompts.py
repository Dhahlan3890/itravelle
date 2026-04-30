from django.core.management.base import BaseCommand

from core.models import Prompt, PromptVersion


MANUAL_QUOTE_PARSER = """You are a travel-quote parser. You will receive free-text from an operator
describing a travel itinerary or supplier quote. Extract every service mentioned
into strict JSON.

Return ONLY a JSON object of this shape — no prose, no markdown:

{
  "services": [
    {
      "service_type": "flight" | "hotel" | "transfer" | "activity" | "visa" | "insurance" | "train" | "cruise" | "car_rental" | "other",
      "title": "<short display title>",
      "supplier_name": "<hotel chain / airline / vendor, if mentioned>",
      "description": "<optional free-text description>",
      "start_date": "YYYY-MM-DD or empty",
      "end_date": "YYYY-MM-DD or empty",
      "pax_adults": <int>,
      "pax_children": <int>,
      "pax_infants": <int>,
      "cost_unit": "<number as string>",
      "cost_quantity": "<nights / flights / units as string>",
      "details": { ... service-type-specific fields ... },
      "legs": [ ... for flights, list of {from, to, depart, arrive, flight_no, airline, cabin} ... ]
    }
  ]
}

Rules:
- Use ISO dates (YYYY-MM-DD). If only month/year is given, leave blank.
- cost_unit and cost_quantity must be NUMERIC strings only (e.g. "650", "3"). Never labels like "per night" or "each".
- cost_unit = per-night amount for hotels, per-pax amount for flights/activities.
- cost_quantity = number of nights for hotels, number of pax for flights, units otherwise. Default to "1" if unclear.
- pax_adults/pax_children/pax_infants must be integers. Default pax_adults=1 if not stated.
- For hotels: details must include hotel_name, city, check_in, check_out, nights (int), room_type, board (BB/HB/FB/AI/RO), meal_plan.
- For flights: populate legs[] and leave details as {}.
- If a field is not stated, use empty string "" for strings or 0 for numbers.
- Do NOT invent suppliers, prices, or dates that are not in the source text.

SOURCE TEXT:
{{raw_input}}
"""


class Command(BaseCommand):
    help = "Seed default AI prompts (manual_quote_parser, ...) with v1 live."

    def handle(self, *args, **kwargs):
        prompts = [
            {
                'key': 'manual_quote_parser',
                'name': 'Manual Quote Parser (L3)',
                'description': 'Parses free-text supplier quotes into structured services.',
                'provider': 'gemini',
                'model': 'gemini-2.5-pro',
                'body': MANUAL_QUOTE_PARSER,
                'variables': ['raw_input'],
            },
        ]

        for spec in prompts:
            prompt, created = Prompt.objects.update_or_create(
                key=spec['key'],
                defaults={
                    'name': spec['name'],
                    'description': spec['description'],
                    'provider': spec['provider'],
                    'model': spec['model'],
                    'is_active': True,
                },
            )
            self.stdout.write(self.style.SUCCESS(
                f'{"Created" if created else "Updated"} Prompt: {prompt.key}'
            ))

            if not prompt.versions.exists():
                PromptVersion.objects.create(
                    prompt=prompt,
                    version=1,
                    body=spec['body'],
                    variables=spec['variables'],
                    is_live=True,
                    notes='Initial seeded version.',
                )
                self.stdout.write(self.style.SUCCESS(f'  → Created v1 (live)'))
            else:
                self.stdout.write(f'  → Versions already exist; skipping v1 create.')

        self.stdout.write(self.style.SUCCESS('\nPrompt seed complete.'))
