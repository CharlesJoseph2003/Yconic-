"""
Service Connections database model (for OAuth tokens)
"""
import sqlalchemy
from app.database.connection import metadata

service_connections = sqlalchemy.Table(
    "service_connections",
    metadata,
    sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
    sqlalchemy.Column("user_id", sqlalchemy.Integer, sqlalchemy.ForeignKey("users.id")),
    sqlalchemy.Column("service", sqlalchemy.String, nullable=False),  # gmail, calendar, drive
    sqlalchemy.Column("encrypted_access_token", sqlalchemy.Text, nullable=False),
    sqlalchemy.Column("encrypted_refresh_token", sqlalchemy.Text, nullable=True),
    sqlalchemy.Column("token_expires_at", sqlalchemy.DateTime, nullable=True),
    sqlalchemy.Column("scopes", sqlalchemy.JSON, nullable=True),
    sqlalchemy.Column("is_active", sqlalchemy.Boolean, default=True),
    sqlalchemy.Column("created_at", sqlalchemy.DateTime, server_default=sqlalchemy.func.now())
)
