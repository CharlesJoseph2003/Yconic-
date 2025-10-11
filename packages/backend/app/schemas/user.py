"""
User schemas
"""
from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime


class UserSignup(BaseModel):
    """User signup request"""
    email: EmailStr


class UserResponse(BaseModel):
    """User response"""
    email: str
    entity_id: str
    created_at: datetime
    
    class Config:
        from_attributes = True
