"""Live chat: REST history + WebSocket realtime stream."""

from fastapi import APIRouter, Depends, WebSocket, WebSocketDisconnect
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import SessionLocal, get_db
from ..models import ChatMessage, Match, User
from ..realtime import manager
from ..schemas import ChatMessageOut
from ..security import decode_access_token

router = APIRouter(prefix="/api/chat", tags=["chat"])


@router.get("/{match_id}/history", response_model=list[ChatMessageOut])
def history(match_id: int, db: Session = Depends(get_db), limit: int = 50):
    stmt = (
        select(ChatMessage)
        .where(ChatMessage.match_id == match_id)
        .order_by(ChatMessage.created_at.desc())
        .limit(limit)
    )
    rows = list(db.execute(stmt).scalars().all())
    return list(reversed(rows))


def _broadcast_payload(msg: ChatMessage) -> dict:
    return {
        "type": "message",
        "id": msg.id,
        "match_id": msg.match_id,
        "username": msg.username,
        "content": msg.content,
        "created_at": msg.created_at.isoformat(),
    }


@router.websocket("/ws/{match_id}")
async def chat_ws(websocket: WebSocket, match_id: int, token: str | None = None):
    """WebSocket endpoint. Pass `?token=<jwt>` to authenticate and post messages.

    Guests (no token) can still connect to watch the chat read-only.
    """
    user_id: int | None = None
    username = "Guest"
    if token:
        payload = decode_access_token(token)
        if payload and "sub" in payload:
            user_id = int(payload["sub"])

    db = SessionLocal()
    try:
        match = db.get(Match, match_id)
        if not match:
            await websocket.close(code=4404)
            return
        if user_id:
            user = db.get(User, user_id)
            if user:
                username = user.username
    finally:
        db.close()

    count = await manager.connect(match_id, websocket)
    await manager.broadcast(match_id, {"type": "viewers", "count": count})

    try:
        while True:
            data = await websocket.receive_json()
            content = (data.get("content") or "").strip()
            if not content:
                continue
            if not user_id:
                await websocket.send_json({"type": "error", "message": "login_required"})
                continue
            content = content[:500]

            db = SessionLocal()
            try:
                msg = ChatMessage(
                    match_id=match_id, user_id=user_id, username=username, content=content
                )
                db.add(msg)
                db.commit()
                db.refresh(msg)
                await manager.broadcast(match_id, _broadcast_payload(msg))
            finally:
                db.close()
    except WebSocketDisconnect:
        count = await manager.disconnect(match_id, websocket)
        await manager.broadcast(match_id, {"type": "viewers", "count": count})
