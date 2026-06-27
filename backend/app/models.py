"""SQLAlchemy ORM models for SportsLive."""

from __future__ import annotations

import enum
from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class SubscriptionPlan(str, enum.Enum):
    free = "free"
    basic = "basic"
    premium = "premium"


class UserRole(str, enum.Enum):
    user = "user"
    admin = "admin"


class MatchStatus(str, enum.Enum):
    scheduled = "scheduled"
    live = "live"
    ended = "ended"


class AccessTier(str, enum.Enum):
    """Minimum plan required to watch a given match."""

    free = "free"
    basic = "basic"
    premium = "premium"
    ppv = "ppv"  # pay-per-view, requires an explicit purchase


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    username: Mapped[str] = mapped_column(String(50), unique=True, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    role: Mapped[UserRole] = mapped_column(Enum(UserRole), default=UserRole.user)
    subscription_plan: Mapped[SubscriptionPlan] = mapped_column(
        Enum(SubscriptionPlan), default=SubscriptionPlan.free
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    subscriptions: Mapped[list[Subscription]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    purchases: Mapped[list[PpvPurchase]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    chat_messages: Mapped[list[ChatMessage]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )


class Team(Base):
    __tablename__ = "teams"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(120), unique=True)
    short_name: Mapped[str] = mapped_column(String(12), default="")
    logo_url: Mapped[str] = mapped_column(String(500), default="")
    sport: Mapped[str] = mapped_column(String(60), default="football")


class Match(Base):
    __tablename__ = "matches"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    title: Mapped[str] = mapped_column(String(200))
    sport: Mapped[str] = mapped_column(String(60), default="football", index=True)
    competition: Mapped[str] = mapped_column(String(120), default="")

    home_team: Mapped[str] = mapped_column(String(120), default="")
    away_team: Mapped[str] = mapped_column(String(120), default="")
    home_logo: Mapped[str] = mapped_column(String(500), default="")
    away_logo: Mapped[str] = mapped_column(String(500), default="")

    thumbnail_url: Mapped[str] = mapped_column(String(500), default="")
    description: Mapped[str] = mapped_column(Text, default="")

    start_time: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    status: Mapped[MatchStatus] = mapped_column(
        Enum(MatchStatus), default=MatchStatus.scheduled, index=True
    )

    access_tier: Mapped[AccessTier] = mapped_column(Enum(AccessTier), default=AccessTier.free)
    ppv_price: Mapped[float] = mapped_column(Float, default=0.0)  # in KES

    # Stream playback (HLS .m3u8). May be empty until the broadcast starts.
    stream_url: Mapped[str] = mapped_column(String(500), default="")
    # Unique key broadcasters push to via RTMP (e.g. OBS).
    stream_key: Mapped[str] = mapped_column(String(120), default="", index=True)

    home_score: Mapped[int] = mapped_column(Integer, default=0)
    away_score: Mapped[int] = mapped_column(Integer, default=0)
    viewer_count: Mapped[int] = mapped_column(Integer, default=0)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    chat_messages: Mapped[list[ChatMessage]] = relationship(
        back_populates="match", cascade="all, delete-orphan"
    )
    purchases: Mapped[list[PpvPurchase]] = relationship(
        back_populates="match", cascade="all, delete-orphan"
    )


class Subscription(Base):
    __tablename__ = "subscriptions"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    plan: Mapped[SubscriptionPlan] = mapped_column(Enum(SubscriptionPlan))
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    expiry_date: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    amount: Mapped[float] = mapped_column(Float, default=0.0)
    provider: Mapped[str] = mapped_column(String(40), default="mock")  # mpesa | stripe | mock

    user: Mapped[User] = relationship(back_populates="subscriptions")


class PpvPurchase(Base):
    __tablename__ = "ppv_purchases"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    match_id: Mapped[int] = mapped_column(ForeignKey("matches.id"), index=True)
    amount: Mapped[float] = mapped_column(Float, default=0.0)
    provider: Mapped[str] = mapped_column(String(40), default="mock")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    user: Mapped[User] = relationship(back_populates="purchases")
    match: Mapped[Match] = relationship(back_populates="purchases")


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    match_id: Mapped[int] = mapped_column(ForeignKey("matches.id"), index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    username: Mapped[str] = mapped_column(String(50))
    content: Mapped[str] = mapped_column(String(500))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    match: Mapped[Match] = relationship(back_populates="chat_messages")
    user: Mapped[User] = relationship(back_populates="chat_messages")
