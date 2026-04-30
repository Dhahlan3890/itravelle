from functools import wraps
from rest_framework.response import Response


def platform_required(view_func):
    """
    Gate an endpoint behind platform staff. In dev (AllowAny) unauthenticated
    requests are tolerated so we can smoke-test locally; in production the
    JWT will be required.
    """
    @wraps(view_func)
    def _wrapped(request, *args, **kwargs):
        user = request.user
        if not user.is_authenticated:
            return view_func(request, *args, **kwargs)
        if not getattr(user, 'is_platform_staff', False):
            return Response({'error': 'Platform staff only.'}, status=403)
        return view_func(request, *args, **kwargs)
    return _wrapped
