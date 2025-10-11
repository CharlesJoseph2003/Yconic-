"""
Service connection database model
"""
import sqlalchemy
from app.database.connection import metadata

connections = sqlalchemy.Table(
    "connections",
    metadata,
    sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
    sqlalchemy.Column("user_id", sqlalchemy.Integer, sqlalchemy.ForeignKey("users.id")),
    sqlalchemy.Column("service_name", sqlalchemy.String),  # gmail, calendar, drive, etc.
    sqlalchemy.Column("composio_connection_id", sqlalchemy.String),
    sqlalchemy.Column("connected_at", sqlalchemy.DateTime, server_default=sqlalchemy.func.now())
)
