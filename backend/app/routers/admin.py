"""Admin: match CRUD, stream control, user management, analytics."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..deps import require_admin
from ..models import (
    Match,
    MatchStatus,
    PpvPurchase,
    Subscription,
    User,
)
from ..schemas import (
    AnalyticsOverview,
    MatchCreate,
    MatchOut,
    MatchUpdate,
    StreamKeyOut,
    UserOut,
)
from ..services import generate_stream_key, resolve_playback_url

router = APIRouter(prefix="/api/admin", tags=["admin"], dependencies=[Depends(require_admin)])


# ---------- Match management ----------
@router.post("/matches", response_model=MatchOut, status_code=201)
def create_match(payload: MatchCreate, db: Session = Depends(get_db)):
    match = Match(**payload.model_dump(), stream_key=generate_stream_key())
    db.add(match)
    db.commit()
    db.refresh(match)
    return match


@router.patch("/matches/{match_id}", response_model=MatchOut)
def update_match(match_id: int, payload: MatchUpdate, db: Session = Depends(get_db)):
    match = db.get(Match, match_id)
    if not match:
        raise HTTPException(status_code=404, detail="Match not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(match, key, value)
    db.commit()
    db.refresh(match)
    return match


@router.delete("/matches/{match_id}", status_code=204)
def delete_match(match_id: int, db: Session = Depends(get_db)):
    match = db.get(Match, match_id)
    if not match:
        raise HTTPException(status_code=404, detail="Match not found")
    db.delete(match)
    db.commit()


@router.post("/matches/{match_id}/go-live", response_model=MatchOut)
def go_live(match_id: int, db: Session = Depends(get_db)):
    match = db.get(Match, match_id)
    if not match:
        raise HTTPException(status_code=404, detail="Match not found")
    match.status = MatchStatus.live
    if not match.stream_url:
        match.stream_url = resolve_playback_url(match)
    db.commit()
    db.refresh(match)
    return match


@router.post("/matches/{match_id}/end", response_model=MatchOut)
def end_match(match_id: int, db: Session = Depends(get_db)):
    match = db.get(Match, match_id)
    if not match:
        raise HTTPException(status_code=404, detail="Match not found")
    match.status = MatchStatus.ended
    db.commit()
    db.refresh(match)
    return match


@router.get("/matches/{match_id}/stream-key", response_model=StreamKeyOut)
def stream_key(match_id: int, db: Session = Depends(get_db)):
    match = db.get(Match, match_id)
    if not match:
        raise HTTPException(status_code=404, detail="Match not found")
    if not match.stream_key:
        match.stream_key = generate_stream_key()
        db.commit()
        db.refresh(match)
    return StreamKeyOut(
        match_id=match.id,
        stream_key=match.stream_key,
        rtmp_ingest_url=settings.rtmp_ingest_url,
        publish_url=f"{settings.rtmp_ingest_url}/{match.stream_key}",
        playback_url=f"{settings.hls_base_url}/{match.stream_key}.m3u8",
    )


# ---------- User management ----------
@router.get("/users", response_model=list[UserOut])
def list_users(db: Session = Depends(get_db), limit: int = 200):
    return list(db.execute(select(User).order_by(User.created_at.desc()).limit(limit)).scalars())


@router.post("/users/{user_id}/toggle-active", response_model=UserOut)
def toggle_active(user_id: int, db: Session = Depends(get_db)):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.is_active = not user.is_active
    db.commit()
    db.refresh(user)
    return user


# ---------- Analytics ----------
@router.get("/analytics", response_model=AnalyticsOverview)
def analytics(db: Session = Depends(get_db)):
    total_users = db.scalar(select(func.count(User.id))) or 0
    active_subs = db.scalar(
        select(func.count(Subscription.id)).where(Subscription.is_active.is_(True))
    ) or 0
    live_matches = db.scalar(
        select(func.count(Match.id)).where(Match.status == MatchStatus.live)
    ) or 0
    total_matches = db.scalar(select(func.count(Match.id))) or 0
    total_viewers = db.scalar(select(func.coalesce(func.sum(Match.viewer_count), 0))) or 0

    sub_revenue = db.scalar(select(func.coalesce(func.sum(Subscription.amount), 0.0))) or 0.0
    ppv_revenue = db.scalar(select(func.coalesce(func.sum(PpvPurchase.amount), 0.0))) or 0.0

    revenue_by_plan: dict[str, float] = {}
    rows = db.execute(
        select(Subscription.plan, func.coalesce(func.sum(Subscription.amount), 0.0)).group_by(
            Subscription.plan
        )
    ).all()
    for plan, amount in rows:
        revenue_by_plan[plan.value if hasattr(plan, "value") else str(plan)] = float(amount)
    revenue_by_plan["ppv"] = float(ppv_revenue)

    return AnalyticsOverview(
        total_users=total_users,
        active_subscriptions=active_subs,
        live_matches=live_matches,
        total_matches=total_matches,
        total_viewers=total_viewers,
        revenue_total=float(sub_revenue + ppv_revenue),
        revenue_by_plan=revenue_by_plan,
    )
