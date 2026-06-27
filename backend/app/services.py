"""Domain services: access control, pricing, stream-key generation."""

from __future__ import annotations

import secrets
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from .config import settings
from .models import (
    AccessTier,
    Match,
    PpvPurchase,
    SubscriptionPlan,
    User,
)

# Pricing in KES (matches the proposed revenue model).
PLAN_PRICES_KES: dict[SubscriptionPlan, float] = {
    SubscriptionPlan.free: 0.0,
    SubscriptionPlan.basic: 299.0,
    SubscriptionPlan.premium: 999.0,
}

# Plan hierarchy used to compare "is plan X >= required tier".
PLAN_RANK: dict[str, int] = {"free": 0, "basic": 1, "premium": 2}


def generate_stream_key() -> str:
    return f"sk_{secrets.token_urlsafe(18)}"


def has_active_ppv(db: Session, user_id: int, match_id: int) -> bool:
    stmt = select(PpvPurchase).where(
        PpvPurchase.user_id == user_id, PpvPurchase.match_id == match_id
    )
    return db.execute(stmt).first() is not None


def can_watch(db: Session, user: User | None, match: Match) -> tuple[bool, str]:
    """Return (allowed, reason). Free matches are open to everyone (incl. guests)."""
    tier = match.access_tier

    if tier == AccessTier.free:
        return True, "ok"

    if user is None:
        return False, "login_required"

    if user.role.value == "admin":
        return True, "ok"

    if tier == AccessTier.ppv:
        if has_active_ppv(db, user.id, match.id):
            return True, "ok"
        return False, "ppv_required"

    # Subscription tiers (basic / premium)
    required = PLAN_RANK.get(tier.value, 99)
    current = PLAN_RANK.get(user.subscription_plan.value, 0)
    if current >= required:
        return True, "ok"
    return False, "subscription_required"


def resolve_playback_url(match: Match) -> str:
    """Prefer the configured stream URL; fall back to a demo HLS so the player works."""
    if match.stream_url:
        return match.stream_url
    if match.stream_key:
        return f"{settings.hls_base_url}/{match.stream_key}.m3u8"
    return settings.demo_hls_url


def utcnow() -> datetime:
    return datetime.now(timezone.utc)
