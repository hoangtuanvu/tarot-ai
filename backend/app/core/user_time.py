"""User-timezone helpers.

The mobile and web clients send the user's IANA timezone name in the
``X-Timezone`` request header (e.g. ``Asia/Ho_Chi_Minh``). These helpers
resolve that header into a usable ``date`` / UTC day-bounds for "today"
queries, so endpoints like daily card, numerology daily reading and
daily insight reset at the user's local midnight rather than UTC.

If the header is missing or invalid, we fall back to the server's local
date — preserving the previous behaviour for older clients.
"""
from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from typing import Optional, Tuple
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import Header

# Re-use a single UTC ZoneInfo instance.
_UTC = ZoneInfo("UTC")
_ONE_DAY = timedelta(days=1)


def resolve_tz(tz_name: Optional[str]) -> ZoneInfo:
    """Return a ``ZoneInfo`` for ``tz_name`` or UTC if missing/invalid."""
    if not tz_name:
        return _UTC
    try:
        return ZoneInfo(tz_name)
    except (ZoneInfoNotFoundError, ValueError):
        return _UTC


def user_today(tz_name: Optional[str]) -> date:
    """Return the current local date for the given IANA timezone name."""
    return datetime.now(resolve_tz(tz_name)).date()


def user_day_bounds_utc(
    day: date, tz_name: Optional[str]
) -> Tuple[datetime, datetime]:
    """Return naive-UTC ``[start, end)`` bounds for the local day ``day``.

    ``start`` is local-midnight converted to UTC, ``end`` is local-midnight
    of the following day in UTC. Returned values are *naive* (``tzinfo`` is
    stripped) for compatibility with the existing SQLAlchemy columns which
    are stored as naive UTC timestamps.
    """
    tz = resolve_tz(tz_name)
    local_start = datetime(day.year, day.month, day.day, tzinfo=tz)
    local_end_day = local_start + _ONE_DAY
    start_utc = local_start.astimezone(timezone.utc).replace(tzinfo=None)
    end_utc = local_end_day.astimezone(timezone.utc).replace(tzinfo=None)
    return start_utc, end_utc


# ── FastAPI dependencies ────────────────────────────────────────────────────


def get_user_tz_name(
    x_timezone: Optional[str] = Header(default=None, alias="X-Timezone"),
) -> Optional[str]:
    """FastAPI dependency returning the raw ``X-Timezone`` header value."""
    return x_timezone


def get_user_today(
    x_timezone: Optional[str] = Header(default=None, alias="X-Timezone"),
) -> date:
    """FastAPI dependency returning today's date in the caller's timezone."""
    return user_today(x_timezone)
