"""
Gemini client — calls Google's Generative Language REST API directly.
No SDK dependency; just `requests`.
"""
import json
import os
import re

import requests

from . import IntegrationError


GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent'


def is_configured():
    return bool(os.getenv('GEMINI_API_KEY'))


def _resolve_prompt(prompt_key, variables):
    """Pull the live PromptVersion body from core.Prompt and substitute {{vars}}."""
    from core.models import Prompt  # local import to avoid Django init issues
    try:
        prompt = Prompt.objects.get(key=prompt_key, is_active=True)
    except Prompt.DoesNotExist:
        raise IntegrationError(f"No active Prompt with key '{prompt_key}'.", status_code=400)
    live = prompt.live_version
    if not live:
        raise IntegrationError(f"Prompt '{prompt_key}' has no live version.", status_code=400)
    body = live.body
    for k, v in (variables or {}).items():
        body = body.replace('{{' + k + '}}', str(v))
    return prompt, live, body


def _extract_json(text):
    """Gemini often wraps JSON in ```json ...```. Strip fences and parse."""
    if not text:
        return None
    text = text.strip()
    fenced = re.search(r'```(?:json)?\s*(\{.*?\}|\[.*?\])\s*```', text, re.DOTALL)
    if fenced:
        text = fenced.group(1)
    else:
        first = text.find('{')
        last = text.rfind('}')
        if first != -1 and last > first:
            text = text[first:last + 1]
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        return None


def generate(prompt_text, *, model=None, temperature=0.2, timeout=60):
    """Low-level: send a raw prompt to Gemini and return the text response."""
    api_key = os.getenv('GEMINI_API_KEY')
    if not api_key:
        raise IntegrationError('GEMINI_API_KEY is not configured.', status_code=503, provider='gemini')

    model = model or os.getenv('GEMINI_MODEL', 'gemini-2.5-pro')
    url = GEMINI_URL.format(model=model)

    try:
        resp = requests.post(
            url,
            params={'key': api_key},
            json={
                'contents': [{'parts': [{'text': prompt_text}]}],
                'generationConfig': {'temperature': temperature, 'responseMimeType': 'application/json'},
            },
            timeout=timeout,
        )
    except requests.RequestException as e:
        raise IntegrationError(f'Gemini network error: {e}', provider='gemini')

    if resp.status_code >= 400:
        raise IntegrationError(
            f'Gemini returned {resp.status_code}: {resp.text[:500]}',
            status_code=502, provider='gemini', raw=resp.text,
        )

    try:
        data = resp.json()
        text = data['candidates'][0]['content']['parts'][0]['text']
    except (KeyError, IndexError, ValueError) as e:
        raise IntegrationError(f'Unexpected Gemini response shape: {e}',
                               provider='gemini', raw=resp.text)
    return text


def parse_manual_quote(raw_text, *, prompt_key='manual_quote_parser'):
    """
    High-level: pull the live `manual_quote_parser` prompt, run Gemini,
    return (parsed_dict, prompt_obj, prompt_version_obj).
    Parsed dict is expected to be: {"services": [ {service_type, title, ...}, ... ]}
    """
    prompt, version, filled = _resolve_prompt(prompt_key, {'raw_input': raw_text})
    response_text = generate(filled, model=prompt.model or None)
    parsed = _extract_json(response_text)
    if parsed is None:
        raise IntegrationError(
            'Gemini response was not valid JSON.',
            provider='gemini', raw=response_text,
        )
    if isinstance(parsed, list):
        parsed = {'services': parsed}
    if 'services' not in parsed:
        parsed = {'services': [], '_raw': parsed}
    return parsed, prompt, version
