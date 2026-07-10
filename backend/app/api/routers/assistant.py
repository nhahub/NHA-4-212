"""AI Assistant API router."""
from datetime import datetime, timezone
from fastapi import APIRouter
from app.schemas.assistant import AssistantRequest, AssistantResponse
from app.services.ai_service import chat

router = APIRouter(prefix="/assistant", tags=["AI Assistant"])


@router.post("/chat", response_model=AssistantResponse, summary="Chat with AI Assistant")
async def assistant_chat(request: AssistantRequest):
    """
    Chat with the Rossmann AI assistant.
    
    The assistant understands the forecasting model, dataset, and business context.
    Supports conversation history for multi-turn dialogue.
    """
    reply = await chat(
        message=request.message,
        history=[msg.model_dump() for msg in request.history],
        context=request.context,
    )
    return AssistantResponse(
        reply=reply,
        timestamp=datetime.now(timezone.utc).isoformat(),
    )
