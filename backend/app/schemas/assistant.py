"""Pydantic schemas for AI assistant."""
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime


class ChatMessage(BaseModel):
    role: str = Field(..., pattern="^(user|assistant|system)$")
    content: str


class AssistantRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    history: List[ChatMessage] = Field(default_factory=list)
    context: Optional[dict] = None  # Optional prediction context


class AssistantResponse(BaseModel):
    reply: str
    timestamp: str
