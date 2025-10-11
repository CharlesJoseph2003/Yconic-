"""
Database connection and setup
"""
import databases
import sqlalchemy
from app.config import get_settings

settings = get_settings()

# Database setup
DATABASE_URL = settings.database_url
database = databases.Database(DATABASE_URL)
metadata = sqlalchemy.MetaData()
engine = sqlalchemy.create_engine(DATABASE_URL)
