"""
Third-party integration clients for the iTravelle Engine.

Each module exposes a thin `is_configured()` + action functions.
Views should catch IntegrationError and return a 502 / 503 with the reason.
"""


class IntegrationError(Exception):
    """Raised when an upstream provider fails or a key is missing."""

    def __init__(self, message, *, status_code=502, provider=None, raw=None):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.provider = provider
        self.raw = raw
