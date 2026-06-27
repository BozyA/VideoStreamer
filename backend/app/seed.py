"""Idempotent seed data: an admin account and a slate of demo matches."""

from datetime import timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .config import settings
from .models import (
    AccessTier,
    Match,
    MatchStatus,
    User,
    UserRole,
    SubscriptionPlan,
)
from .security import hash_password
from .services import generate_stream_key, utcnow

DEMO_HLS = "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8"
TEARS = "https://test-streams.mux.dev/pts_shift/master.m3u8"


def seed(db: Session) -> None:
    _seed_admin(db)
    _seed_matches(db)


def _seed_admin(db: Session) -> None:
    existing = db.execute(
        select(User).where(User.email == settings.seed_admin_email)
    ).scalar_one_or_none()
    if existing:
        return
    admin = User(
        username="admin",
        email=settings.seed_admin_email,
        password_hash=hash_password(settings.seed_admin_password),
        role=UserRole.admin,
        subscription_plan=SubscriptionPlan.premium,
    )
    db.add(admin)
    db.commit()


def _seed_matches(db: Session) -> None:
    count = db.scalar(select(func.count(Match.id))) or 0
    if count > 0:
        return

    now = utcnow()
    matches = [
        Match(
            title="Arsenal vs Manchester City",
            sport="football",
            competition="Premier League",
            home_team="Arsenal",
            away_team="Man City",
            home_logo="https://upload.wikimedia.org/wikipedia/en/5/53/Arsenal_FC.svg",
            away_logo="https://upload.wikimedia.org/wikipedia/en/e/eb/Manchester_City_FC_badge.svg",
            thumbnail_url="https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d?w=1200&q=80",
            description="Top-of-the-table clash at the Emirates Stadium.",
            start_time=now - timedelta(minutes=20),
            status=MatchStatus.live,
            access_tier=AccessTier.free,
            stream_url=DEMO_HLS,
            stream_key=generate_stream_key(),
            home_score=1,
            away_score=1,
            viewer_count=8421,
        ),
        Match(
            title="Fury vs Usyk II",
            sport="boxing",
            competition="Undisputed Heavyweight",
            home_team="Tyson Fury",
            away_team="Oleksandr Usyk",
            thumbnail_url="https://images.unsplash.com/photo-1517649763962-0c623066013b?w=1200&q=80",
            description="The rematch for all the marbles. 12 rounds, championship boxing.",
            start_time=now - timedelta(minutes=5),
            status=MatchStatus.live,
            access_tier=AccessTier.ppv,
            ppv_price=500.0,
            stream_url=TEARS,
            stream_key=generate_stream_key(),
            viewer_count=15280,
        ),
        Match(
            title="Real Madrid vs Barcelona",
            sport="football",
            competition="El Clasico",
            home_team="Real Madrid",
            away_team="Barcelona",
            thumbnail_url="https://images.unsplash.com/photo-1522778526097-ce0a22ceb253?w=1200&q=80",
            description="The biggest rivalry in club football returns.",
            start_time=now + timedelta(hours=3),
            status=MatchStatus.scheduled,
            access_tier=AccessTier.basic,
            stream_key=generate_stream_key(),
        ),
        Match(
            title="Lakers vs Celtics",
            sport="basketball",
            competition="NBA",
            home_team="LA Lakers",
            away_team="Boston Celtics",
            thumbnail_url="https://images.unsplash.com/photo-1546519638-68e109498ffc?w=1200&q=80",
            description="Storied rivalry under the bright lights.",
            start_time=now + timedelta(hours=6),
            status=MatchStatus.scheduled,
            access_tier=AccessTier.premium,
            stream_key=generate_stream_key(),
        ),
        Match(
            title="Kenya vs Nigeria",
            sport="football",
            competition="AFCON Qualifier",
            home_team="Kenya",
            away_team="Nigeria",
            thumbnail_url="https://images.unsplash.com/photo-1459865264687-595d652de67e?w=1200&q=80",
            description="Harambee Stars host the Super Eagles in Nairobi.",
            start_time=now + timedelta(days=1),
            status=MatchStatus.scheduled,
            access_tier=AccessTier.free,
            stream_key=generate_stream_key(),
        ),
        Match(
            title="Verstappen vs Norris - Monaco GP",
            sport="motorsport",
            competition="Formula 1",
            home_team="Red Bull",
            away_team="McLaren",
            thumbnail_url="https://images.unsplash.com/photo-1504707748692-419802cf939d?w=1200&q=80",
            description="Lights out around the streets of Monte Carlo.",
            start_time=now + timedelta(days=2),
            status=MatchStatus.scheduled,
            access_tier=AccessTier.premium,
            stream_key=generate_stream_key(),
        ),
    ]
    db.add_all(matches)
    db.commit()
