"""
User Settings database model
"""
import sqlalchemy
from app.database.connection import metadata

user_settings = sqlalchemy.Table(
    "user_settings",
    metadata,
    sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
    sqlalchemy.Column("user_id", sqlalchemy.Integer, sqlalchemy.ForeignKey("users.id"), unique=True),
    sqlalchemy.Column("theme", sqlalchemy.String, default="system"),  # light, dark, system
    sqlalchemy.Column("notifications_enabled", sqlalchemy.Boolean, default=True),
    sqlalchemy.Column("notification_task_completion", sqlalchemy.Boolean, default=True),
    sqlalchemy.Column("notification_api_errors", sqlalchemy.Boolean, default=True),
    sqlalchemy.Column("language", sqlalchemy.String, default="en"),
    sqlalchemy.Column("updated_at", sqlalchemy.DateTime, server_default=sqlalchemy.func.now(), onupdate=sqlalchemy.func.now())
)
