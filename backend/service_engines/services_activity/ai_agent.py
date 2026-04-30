"""
AI agent for the Activity service engine.

`PROMPT_KEY` resolves a live prompt from `core.Prompt` via
`api/prompts.py::resolve_prompt()` (added in Phase D). Until then,
`PROMPT_DEFAULT` is the fallback the specialist uses.
"""

PROMPT_KEY = 'service.activity.structure'

PROMPT_DEFAULT = """\
You are a specialist for Activity services in a travel operator context.
Given a free-form requirement, return a single JSON object with the
fields relevant to a Activity line item (dates, locations, pax, pricing
hints). Do not wrap the JSON in prose.
"""
