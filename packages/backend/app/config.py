"""
Configuration management for the Julie AI Assistant API
"""
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import field_validator
from functools import lru_cache
from typing import List, Union


class Settings(BaseSettings):
    """Application settings"""
    
    # API Settings
    api_title: str = "Julie AI Assistant API"
    api_version: str = "2.0"
    api_description: str = "Your Personal AI Assistant with Google Workspace integration"
    
    # Server Settings
    host: str = "127.0.0.1"
    port: int = 8000
    
    # Database
    database_url: str = "sqlite:///./data/users.db"
    
    # Composio
    composio_api_key: str = "ak_JlLjwjKl_CaU-e20aIoV"
    
    # CORS - can be a comma-separated string or a list
    cors_origins: Union[List[str], str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]
    
    # Auth Config IDs
    auth_configs: dict = {
        "gmail": "ac_2rRGkiYox5z-",
        "calendar": "ac_7SwRZf9IhNOk",
        "drive": "ac_wbvmqF2m9b4e",
        "docs": "ac_W2NUn7ck2YdP",
        "sheets": "ac_yu4IpQP7a3DS",
        "tasks": "ac_TYZLCju5PZo3",
        "meet": "ac_wpFtFeMLSukE",
        "github": "ac_hvDDgmZNP2VO",
        "classroom": "ac_IrT1oy469EOR"
    }
    
    @field_validator('cors_origins', mode='before')
    @classmethod
    def parse_cors_origins(cls, v):
        """Parse CORS origins from string or list"""
        if isinstance(v, str):
            # Split by comma and strip whitespace
            return [origin.strip() for origin in v.split(',')]
        return v
    
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )


@lru_cache()
def get_settings() -> Settings:
    """Get cached settings instance"""
    return Settings()
