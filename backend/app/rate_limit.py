"""
Very small in-process rate limiter for the authentication endpoints.

It is intentionally dependency free: the project only needs to slow down
password guessing on a single uvicorn worker. Behind multiple workers or a
reverse proxy, move this to the proxy (nginx/Cloudflare) instead.

The allowance is configurable through AUTH_RATE_LIMIT_MAX_ATTEMPTS and
AUTH_RATE_LIMIT_WINDOW_SECONDS so tests and local development can relax it.

Note: X-Forwarded-For is trusted as-is, which is only correct when the API is
reached through a proxy that overwrites the header.
"""
import threading
import time

from fastapi import HTTPException, Request, status

from .config import settings

_attempts: dict[str, list[float]] = {}
_lock = threading.Lock()


def _client_key(request: Request) -> str:
    forwarded_for = request.headers.get("x-forwarded-for")
    if forwarded_for:
        return forwarded_for.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def _prune(now: float, window: float) -> None:
    """Drops keys that have no attempts left inside the window."""
    stale = [
        key
        for key, hits in _attempts.items()
        if not hits or now - hits[-1] >= window
    ]
    for key in stale:
        _attempts.pop(key, None)


def check_auth_rate_limit(request: Request, scope: str) -> None:
    """Raises HTTP 429 when the caller exceeded the allowance for `scope`."""
    window = settings.AUTH_RATE_LIMIT_WINDOW_SECONDS
    max_attempts = settings.AUTH_RATE_LIMIT_MAX_ATTEMPTS
    key = f"{scope}:{_client_key(request)}"
    now = time.monotonic()

    with _lock:
        if len(_attempts) > 1000:
            _prune(now, window)

        hits = [hit for hit in _attempts.get(key, []) if now - hit < window]
        if len(hits) >= max_attempts:
            _attempts[key] = hits
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many attempts. Please try again in a few minutes.",
                headers={"Retry-After": str(window)},
            )

        hits.append(now)
        _attempts[key] = hits


def reset_rate_limit() -> None:
    """Test helper: clears every recorded attempt."""
    with _lock:
        _attempts.clear()
