"""Streaming ingest hooks.

These endpoints are called by the nginx-rtmp module when a broadcaster (e.g. OBS
on-site at the stadium/arena) starts or stops pushing a stream. They flip the
corresponding match to `live` / `ended` automatically, bridging the on-ground
event to the platform.

nginx-rtmp config example (see /streaming/nginx.conf):
    on_publish      http://backend:8000/api/streaming/on-publish;
    on_publish_done http://backend:8000/api/streaming/on-publish-done;
"""

from fastapi import APIRouter, Depends, Form
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..models import Match, MatchStatus

router = APIRouter(prefix="/api/streaming", tags=["streaming"])


def _match_by_key(db: Session, stream_key: str) -> Match | None:
    if not stream_key:
        return None
    return db.execute(
        select(Match).where(Match.stream_key == stream_key)
    ).scalar_one_or_none()


@router.post("/on-publish")
def on_publish(db: Session = Depends(get_db), name: str = Form(default="")):
    """Called by nginx-rtmp when a stream starts. `name` is the stream key."""
    match = _match_by_key(db, name)
    if not match:
        # Returning 200 lets nginx accept unknown keys; tighten in production.
        return {"status": "ignored", "reason": "unknown_stream_key"}
    match.status = MatchStatus.live
    match.stream_url = f"{settings.hls_base_url}/{name}.m3u8"
    db.commit()
    return {"status": "live", "match_id": match.id}


@router.post("/on-publish-done")
def on_publish_done(db: Session = Depends(get_db), name: str = Form(default="")):
    """Called by nginx-rtmp when a stream ends."""
    match = _match_by_key(db, name)
    if not match:
        return {"status": "ignored"}
    match.status = MatchStatus.ended
    db.commit()
    return {"status": "ended", "match_id": match.id}
