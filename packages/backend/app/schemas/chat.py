"""
Chat schemas
"""
from pydantic import BaseModel, EmailStr
from typing import Optional, List, Dict


class QueryRequest(BaseModel):
    """One-time query request (stateless)"""
    email: str  # Changed from EmailStr to allow local domains
    query: str


class QueryResponse(BaseModel):
    """Query response"""
    email: str
    query: str
    result: str


class ChatRequest(BaseModel):
    """Chat request with memory"""
    email: str  # Changed from EmailStr to allow local domains
    session_id: Optional[str] = None  # Optional - will create new session if not provided
    message: str


class ChatMessage(BaseModel):
    """Single chat message"""
    role: str  # 'user' or 'assistant'
    content: str


class ChatResponse(BaseModel):
    """Chat response with history"""
    session_id: str
    message: str
    response: str
    history: List[Dict[str, str]] = []
