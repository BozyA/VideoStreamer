"""Pydantic schemas (request/response models)."""

from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from .models import AccessTier, MatchStatus, SubscriptionPlan, UserRole


# ---------- Auth / Users ----------
class UserRegister(BaseModel):
    username: str = Field(min_length=3, max_length=50)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str
    email: EmailStr
    role: UserRole
    subscription_plan: SubscriptionPlan
    is_active: bool
    created_at: datetime


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------- Matches ----------
class MatchBase(BaseModel):
    title: str
    sport: str = "football"
    competition: str = ""
    home_team: str = ""
    away_team: str = ""
    home_logo: str = ""
    away_logo: str = ""
    thumbnail_url: str = ""
    description: str = ""
    start_time: datetime
    access_tier: AccessTier = AccessTier.free
    ppv_price: float = 0.0


class MatchCreate(MatchBase):
    pass


class MatchUpdate(BaseModel):
    title: Optional[str] = None
    sport: Optional[str] = None
    competition: Optional[str] = None
    home_team: Optional[str] = None
    away_team: Optional[str] = None
    home_logo: Optional[str] = None
    away_logo: Optional[str] = None
    thumbnail_url: Optional[str] = None
    description: Optional[str] = None
    start_time: Optional[datetime] = None
    status: Optional[MatchStatus] = None
    access_tier: Optional[AccessTier] = None
    ppv_price: Optional[float] = None
    stream_url: Optional[str] = None
    home_score: Optional[int] = None
    away_score: Optional[int] = None


class MatchOut(MatchBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    status: MatchStatus
    home_score: int
    away_score: int
    viewer_count: int
    created_at: datetime


class MatchPlayback(BaseModel):
    """Returned by the playback endpoint after access checks pass."""

    match_id: int
    stream_url: str
    status: MatchStatus
    access_granted: bool
    reason: str = "ok"


# ---------- Subscriptions / Payments ----------
class SubscribeRequest(BaseModel):
    plan: SubscriptionPlan
    provider: str = "mock"  # mpesa | stripe | mock


class SubscriptionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    plan: SubscriptionPlan
    started_at: datetime
    expiry_date: datetime
    is_active: bool
    amount: float
    provider: str


class PpvRequest(BaseModel):
    match_id: int
    provider: str = "mock"


# ---------- Chat ----------
class ChatMessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    match_id: int
    username: str
    content: str
    created_at: datetime


# ---------- Streaming / Admin ----------
class StreamKeyOut(BaseModel):
    match_id: int
    stream_key: str
    rtmp_ingest_url: str
    publish_url: str
    playback_url: str


class AnalyticsOverview(BaseModel):
    total_users: int
    active_subscriptions: int
    live_matches: int
    total_matches: int
    total_viewers: int
    revenue_total: float
    revenue_by_plan: dict[str, float]
