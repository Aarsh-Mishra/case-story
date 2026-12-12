"""Limits how often one user can call a paid service."""
import time
from collections import defaultdict, deque
from threading import Lock

from .errors import ApiError

window_seconds = 60
max_calls = 60
recent_calls: dict[str, deque] = defaultdict(deque)
lock = Lock()


def check_rate_limit(user_id: str) -> None:
    now = time.monotonic()
    with lock:
        calls = recent_calls[user_id]
        while calls and now - calls[0] > window_seconds:
            calls.popleft()
        if len(calls) >= max_calls:
            raise ApiError('TOO_MANY_REQUESTS', 429, 'Please wait a moment and try again.')
        calls.append(now)
