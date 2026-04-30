"""
Quotation PDF renderer.

Per AGENTS.md: trip quotations render from `api/templates/quotation.html`
with xhtml2pdf. Mirrors finance.services.invoice_pdf in shape so both
endpoints behave the same way.
"""
from __future__ import annotations

from io import BytesIO

from django.template import TemplateDoesNotExist
from django.template.loader import render_to_string


class PdfRenderError(Exception):
    pass


def render_quotation_pdf(trip) -> bytes:
    """Render a Trip to quotation PDF bytes. Requires `api/templates/quotation.html`."""
    try:
        from xhtml2pdf import pisa  # type: ignore
    except ImportError as e:
        raise PdfRenderError(
            'xhtml2pdf is not installed. Add it to requirements.txt.'
        ) from e

    try:
        html = render_to_string('quotation.html', {
            'trip': trip,
            'services': trip.services.all().order_by('position', 'id'),
            'organization': trip.organization,
            'client': getattr(trip, 'client', None) or getattr(trip, 'client_org', None),
        })
    except TemplateDoesNotExist as e:
        raise PdfRenderError(
            'Missing template api/templates/quotation.html.'
        ) from e

    buf = BytesIO()
    result = pisa.CreatePDF(html, dest=buf, encoding='utf-8')
    if result.err:
        raise PdfRenderError(f'xhtml2pdf reported {result.err} errors during render.')
    return buf.getvalue()
