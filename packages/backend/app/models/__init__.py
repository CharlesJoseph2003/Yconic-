"""
Database models
"""
from app.models.user import users
from app.models.connection import connections
from app.models.chat import chat_sessions, chat_messages

__all__ = ["users", "connections", "chat_sessions", "chat_messages"]


def init_db():
    """Initialize database tables"""
    from app.database.connection import metadata, engine
    metadata.create_all(engine)
