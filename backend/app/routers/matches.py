"""Public match listing + playback resolution."""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user_optional
from ..models import Match, MatchStatus, User
from ..schemas import MatchOut, MatchPlayback
from ..services import can_watch, resolve_playback_url

router = APIRouter(prefix="/api/matches", tags=["matches"])


@router.get("", response_model=list[MatchOut])
def list_matches(
    db: Session = Depends(get_db),
    status_filter: Optional[MatchStatus] = Query(default=None, alias="status"),
    sport: Optional[str] = None,
    limit: int = Query(default=100, le=200),
):
    stmt = select(Match)
    if status_filter is not None:
        stmt = stmt.where(Match.status == status_filter)
    if sport:
        stmt = stmt.where(Match.sport == sport)
    stmt = stmt.order_by(Match.start_time.asc()).limit(limit)
    return list(db.execute(stmt).scalars().all())


@router.get("/live", response_model=list[MatchOut])
def list_live(db: Session = Depends(get_db)):
    stmt = select(Match).where(Match.status == MatchStatus.live).order_by(Match.start_time.desc())
    return list(db.execute(stmt).scalars().all())


@router.get("/{match_id}", response_model=MatchOut)
def get_match(match_id: int, db: Session = Depends(get_db)):
    match = db.get(Match, match_id)
    if not match:
        raise HTTPException(status_code=404, detail="Match not found")
    return match


@router.get("/{match_id}/playback", response_model=MatchPlayback)
def get_playback(
    match_id: int,
    db: Session = Depends(get_db),
    user: User | None = Depends(get_current_user_optional),
):
    match = db.get(Match, match_id)
    if not match:
        raise HTTPException(status_code=404, detail="Match not found")

    allowed, reason = can_watch(db, user, match)
    if not allowed:
        return MatchPlayback(
            match_id=match.id,
            stream_url="",
            status=match.status,
            access_granted=False,
            reason=reason,
        )

    return MatchPlayback(
        match_id=match.id,
        stream_url=resolve_playback_url(match),
        status=match.status,
        access_granted=True,
        reason="ok",
    )
