"""
Main FastAPI application for Julie AI Assistant
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import get_settings
from app.database.connection import database, engine, metadata
from app.api import auth, chat, services, api_keys, connect_router

settings = get_settings()

# Create FastAPI app
app = FastAPI(
    title=settings.api_title,
    version=settings.api_version,
    description=settings.api_description,
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup():
    """Connect to database on startup"""
    # Initialize database tables
    from app.models import init_db

    init_db()

    await database.connect()
    print(f"✓ Database connected")
    print(f"✓ Server running on http://{settings.host}:{settings.port}")


@app.on_event("shutdown")
async def shutdown():
    """Disconnect from database on shutdown"""
    await database.disconnect()
    print("✓ Database disconnected")


@app.get("/")
async def root():
    """Health check and API information"""
    return {
        "message": settings.api_title,
        "version": settings.api_version,
        "features": [
            "Multi-user support",
            "OAuth connections",
            "Chat with memory",
            "Clarifying questions",
        ],
        "endpoints": {
            "signup": "POST /signup - Create a new user account",
            "connect_service": "POST /connect/{service} - Connect a Google/GitHub service",
            "get_services": "GET /services/{email} - List connected services",
            "query": "POST /query - One-time query (stateless, no memory)",
            "chat": "POST /chat - Chat with memory (maintains context)",
            "get_sessions": "GET /chat/sessions/{email} - List all chat sessions",
            "get_history": "GET /chat/history/{session_id} - Get conversation history",
        },
    }


# Include routers
app.include_router(auth.router, tags=["auth"])
app.include_router(connect_router, tags=["services"])  # Connect/disconnect routes at root level
app.include_router(services.router, prefix="/services", tags=["services"])
app.include_router(chat.router, prefix="/chat", tags=["chat"])
app.include_router(api_keys.router, prefix="/api-keys", tags=["api-keys"])
