"""
API Keys database model
"""
import sqlalchemy
from app.database.connection import metadata

api_keys = sqlalchemy.Table(
    "api_keys",
    metadata,
    sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
    sqlalchemy.Column("user_id", sqlalchemy.Integer, sqlalchemy.ForeignKey("users.id")),
    sqlalchemy.Column("provider", sqlalchemy.String),  # openai, anthropic, google, custom
    sqlalchemy.Column("encrypted_key", sqlalchemy.Text),  # Encrypted API key
    sqlalchemy.Column("masked_key", sqlalchemy.String),  # For display (e.g., "sk-...abc123")
    sqlalchemy.Column("is_active", sqlalchemy.Boolean, default=True),
    sqlalchemy.Column("created_at", sqlalchemy.DateTime, server_default=sqlalchemy.func.now()),
    sqlalchemy.Column("last_tested", sqlalchemy.DateTime, nullable=True),
    sqlalchemy.Column("test_result_success", sqlalchemy.Boolean, nullable=True),
    sqlalchemy.Column("test_result_message", sqlalchemy.String, nullable=True),
    sqlalchemy.UniqueConstraint("user_id", "provider", name="unique_user_provider")
)
