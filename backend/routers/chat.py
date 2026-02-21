"""
Chat Router — REST and WebSocket endpoints for AI chat interactions.
Supports streaming responses via WebSocket for real-time typing effect.
"""
import json
from typing import List, Dict, Any

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from services.ai_service import stream_ai_response

router = APIRouter()


class ChatRequest(BaseModel):
    """Request model for the chat REST endpoint."""
    message: str
    history: List[Dict[str, str]] = []
    files: List[Dict[str, Any]] = []


@router.post("/chat")
async def chat_rest(request: ChatRequest):
    """
    REST endpoint for chat (streaming SSE response).

    Args:
        request: ChatRequest containing message, history, and file metadata.

    Returns:
        StreamingResponse with text/event-stream content type.
    """
    async def event_generator():
        async for chunk in stream_ai_response(
            request.message, request.history, request.files
        ):
            yield f"data: {json.dumps({'text': chunk})}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        }
    )


@router.websocket("/ws/chat")
async def chat_websocket(websocket: WebSocket):
    """
    WebSocket endpoint for real-time streaming chat.
    Receives JSON messages and streams AI response tokens back.
    """
    await websocket.accept()
    try:
        while True:
            raw = await websocket.receive_text()
            data = json.loads(raw)

            message = data.get("message", "")
            history = data.get("history", [])
            files = data.get("files", [])

            async for chunk in stream_ai_response(message, history, files):
                await websocket.send_text(
                    json.dumps({"type": "chunk", "text": chunk})
                )

            await websocket.send_text(json.dumps({"type": "done"}))

    except WebSocketDisconnect:
        pass
    except Exception as e:
        await websocket.send_text(
            json.dumps({"type": "error", "text": str(e)})
        )
