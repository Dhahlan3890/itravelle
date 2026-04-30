"""
Invoice PDF renderer.

Per AGENTS.md: PDFs live in `api/templates/invoice.html` and are rendered
with xhtml2pdf. This module loads the template, renders it against the
Invoice + InvoiceLineItem queryset, and returns the PDF bytes.

The template may not exist yet — callers get a clear error in that case so
it's easy to spot during scaffolding.
"""
from __future__ import annotations

from io import BytesIO

from django.template.loader import render_to_string
from django.template import TemplateDoesNotExist


class PdfRenderError(Exception):
    pass


def render_invoice_pdf(invoice) -> bytes:
    """Render an Invoice to PDF bytes. Requires `api/templates/invoice.html`."""
    try:
        from xhtml2pdf import pisa  # type: ignore
    except ImportError as e:
        raise PdfRenderError(
            'xhtml2pdf is not installed. Add it to requirements.txt.'
        ) from e

    try:
        html = render_to_string('invoice.html', {
            'invoice': invoice,
            'line_items': invoice.line_items.all(),
            'organization': invoice.organization,
            'client': invoice.client,
        })
    except TemplateDoesNotExist as e:
        raise PdfRenderError(
            'Missing template api/templates/invoice.html. '
            'Per AGENTS.md this is where the invoice PDF template lives.'
        ) from e

    buf = BytesIO()
    result = pisa.CreatePDF(html, dest=buf, encoding='utf-8')
    if result.err:
        raise PdfRenderError(f'xhtml2pdf reported {result.err} errors during render.')
    return buf.getvalue()
