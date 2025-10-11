"""
Service connection schemas
"""
from pydantic import BaseModel, EmailStr


class ConnectServiceRequest(BaseModel):
    """Request to connect a service"""
    email: EmailStr
    service: str  # gmail, calendar, drive, etc.


class ConnectServiceResponse(BaseModel):
    """Response with OAuth URL"""
    auth_url: str
    message: str
    service: str
