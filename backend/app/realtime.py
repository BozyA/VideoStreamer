"""In-memory WebSocket connection manager for live chat + viewer counts.

For a single process this is enough. To scale horizontally across many API
servers, replace the broadcast with a Redis pub/sub fan-out (see README).
"""

from __future__ import annotations

import asyncio
from collections import defaultdict

from fastapi import WebSocket


class RoomManager:
    def __init__(self) -> None:
        # match_id -> set of websockets
        self._rooms: dict[int, set[WebSocket]] = defaultdict(set)
        self._lock = asyncio.Lock()

    async def connect(self, match_id: int, ws: WebSocket) -> int:
        await ws.accept()
        async with self._lock:
            self._rooms[match_id].add(ws)
            return len(self._rooms[match_id])

    async def disconnect(self, match_id: int, ws: WebSocket) -> int:
        async with self._lock:
            self._rooms[match_id].discard(ws)
            return len(self._rooms[match_id])

    def viewer_count(self, match_id: int) -> int:
        return len(self._rooms.get(match_id, ()))

    async def broadcast(self, match_id: int, message: dict) -> None:
        dead: list[WebSocket] = []
        for ws in list(self._rooms.get(match_id, ())):
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(ws)
        if dead:
            async with self._lock:
                for ws in dead:
                    self._rooms[match_id].discard(ws)


manager = RoomManager()
