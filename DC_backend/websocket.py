from typing import Any
from fastapi import WebSocket


async def websocket_endpoint(websocket: WebSocket, token: str | None = None) -> None:
    # Minimal stub that accepts and then closes immediately
    await websocket.accept()
    await websocket.close()


async def broadcast_solve_event(username: str, question_id: int, awarded: int, total_score: int) -> None:
    # No-op stub
    return None


async def broadcast_meta_event(username: str, awarded: int, total_score: int) -> None:
    # No-op stub
    return None


async def broadcast_hint_event(username: str, question_id: int) -> None:
    # No-op stub
    return None

from fastapi import WebSocket, WebSocketDisconnect, Depends
from sqlalchemy.orm import Session
from database import get_db
from models import User
from auth import verify_token
from typing import List
import json

class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def send_personal_message(self, message: str, websocket: WebSocket):
        await websocket.send_text(message)

    async def broadcast(self, message: str):
        for connection in self.active_connections:
            try:
                await connection.send_text(message)
            except:
                # Remove disconnected connections
                self.active_connections.remove(connection)

manager = ConnectionManager()

async def websocket_endpoint(websocket: WebSocket, token: str = None):
    """WebSocket endpoint for real-time leaderboard updates."""
    if not token:
        await websocket.close(code=1008, reason="No token provided")
        return
    
    # Verify token
    payload = verify_token(token)
    if not payload:
        await websocket.close(code=1008, reason="Invalid token")
        return
    
    await manager.connect(websocket)
    try:
        while True:
            # Keep connection alive
            data = await websocket.receive_text()
            # Echo back for ping/pong
            await websocket.send_text(data)
    except WebSocketDisconnect:
        manager.disconnect(websocket)

async def broadcast_solve_event(username: str, question_id: int, awarded_points: int, total_score: int):
    """Broadcast a solve event to all connected clients."""
    message = {
        "type": "solve",
        "payload": {
            "user": username,
            "question_id": question_id,
            "awarded_points": awarded_points,
            "total_score": total_score
        }
    }
    await manager.broadcast(json.dumps(message))

async def broadcast_meta_event(username: str, awarded_points: int, total_score: int):
    """Broadcast a meta solve event to all connected clients."""
    message = {
        "type": "meta",
        "payload": {
            "user": username,
            "awarded_points": awarded_points,
            "total_score": total_score
        }
    }
    await manager.broadcast(json.dumps(message))

async def broadcast_hint_event(username: str, question_id: int):
    """Broadcast a hint usage event to all connected clients."""
    message = {
        "type": "hint",
        "payload": {
            "user": username,
            "question_id": question_id
        }
    }
    await manager.broadcast(json.dumps(message))
