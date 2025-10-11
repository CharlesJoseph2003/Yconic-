"""
Database models
"""
from app.models.user import users
from app.models.connection import connections
from app.models.chat import chat_sessions, chat_messages
from app.models.api_keys import api_keys

__all__ = ["users", "connections", "chat_sessions", "chat_messages", "api_keys"]


def init_db():
    """Initialize database tables"""
    from app.database.connection import metadata, engine
    metadata.create_all(engine)
