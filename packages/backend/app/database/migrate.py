"""
Database migration script
Run this to add new tables to existing database
"""
import sys
import os

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.database.connection import engine, metadata
from app.models import tasks, service_connections, user_settings


def migrate():
    """Create new tables if they don't exist"""
    print("Starting database migration...")
    
    # Create all tables defined in metadata
    # This will only create tables that don't exist yet
    metadata.create_all(engine)
    
    print("✓ Migration complete!")
    print("  - tasks table")
    print("  - service_connections table")
    print("  - user_settings table")


if __name__ == "__main__":
    migrate()
