# Design Document

## Overview

This design outlines the strategy for cleaning up the backend directory, ensuring the Python backend is production-ready, and preparing the codebase for version control. The Python backend will be the primary backend, and the TypeScript backend will be archived.

## Current State Analysis

### Backend Directory Structure

```
packages/backend/
├── dist/                    # ❌ TypeScript build artifacts (legacy)
├── python/                  # ✅ Active Python backend
│   ├── app/
│   ├── data/
│   ├── tests/
│   ├── requirements.txt
│   └── run.py
├── src/                     # ❌ TypeScript source (legacy)
│   ├── config/
│   ├── errors/
│   ├── providers/
│   ├── services/
│   └── utils/
├── package.json             # ❌ TypeScript dependencies (legacy)
└── tsconfig.json            # ❌ TypeScript config (legacy)
```

### Issues Identified

1. **Dual Backend Confusion**: Both TypeScript and Python backends exist
2. **Legacy Code**: TypeScript backend is not actively used
3. **Build Artifacts**: `dist/` directory contains compiled files
4. **Unclear Primary Backend**: Not obvious which backend is active
5. **Potential Conflicts**: Two different implementations may cause confusion

## Target Architecture

### Cleaned Backend Structure

```
packages/backend/
├── app/                     # ✅ Python application (moved up)
│   ├── __init__.py
│   ├── main.py
│   ├── config.py
│   ├── api/
│   ├── models/
│   ├── schemas/
│   ├── services/
│   ├── database/
│   └── utils/
├── data/                    # ✅ Database files
├── tests/                   # ✅ Test files
├── requirements.txt         # ✅ Python dependencies
├── .env.example             # ✅ Environment template
├── README.md                # ✅ Backend documentation
├── run.py                   # ✅ Entry point
├── .gitignore               # ✅ Git ignore rules
└── legacy/                  # ✅ Archived TypeScript backend
    ├── src/
    ├── dist/
    ├── package.json
    ├── tsconfig.json
    └── README.md            # Explains this is archived
```

## Design Decisions

### Decision 1: Archive TypeScript Backend

**Rationale:**
- Python backend is functional and actively used
- TypeScript backend is not referenced in current implementation
- Keeping both creates confusion
- Archiving preserves history without cluttering active code

**Implementation:**
- Move TypeScript code to `legacy/` directory
- Add README explaining it's archived
- Update main README to clarify Python is the active backend

### Decision 2: Flatten Python Backend Structure

**Rationale:**
- Current structure has unnecessary nesting (`packages/backend/python/`)
- Python backend should be at `packages/backend/` level
- Simpler paths make development easier
- Follows standard Python project conventions

**Implementation:**
- Move `packages/backend/python/*` to `packages/backend/`
- Update all import paths if needed
- Update documentation and scripts

### Decision 3: Enhance .gitignore

**Rationale:**
- Prevent committing sensitive data
- Exclude build artifacts and cache files
- Keep repository clean

**Implementation:**
```gitignore
# Python
__pycache__/
*.py[cod]
*$py.class
*.so
.Python
*.egg-info/
dist/
build/

# Environment
.env
.env.local
*.env

# Database
data/*.db
data/*.db-wal
data/*.db-shm
*.sqlite
*.sqlite3

# IDE
.vscode/
.idea/
*.swp
*.swo

# Logs
*.log
logs/

# OS
.DS_Store
Thumbs.db

# Legacy
legacy/node_modules/
legacy/dist/
```

### Decision 4: Add Production Configurations

**Rationale:**
- Backend needs proper production settings
- Environment-based configuration
- Security best practices

**Implementation:**
- Add production-ready config.py
- Implement proper logging
- Add health check endpoints
- Configure CORS properly
- Add rate limiting

### Decision 5: Improve Documentation

**Rationale:**
- Clear documentation reduces onboarding time
- Helps with maintenance and troubleshooting
- Essential for team collaboration

**Implementation:**
- Update README with setup instructions
- Add API documentation
- Include deployment guide
- Add troubleshooting section

## Components and Interfaces

### Updated Backend README

```markdown
# Julie Backend API

Python FastAPI backend for Julie AI Assistant.

## Quick Start

```bash
# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your settings

# Run development server
python run.py
```

## API Documentation

Once running, visit:
- Swagger UI: http://127.0.0.1:8000/docs
- ReDoc: http://127.0.0.1:8000/redoc

## Project Structure

```
backend/
├── app/              # Application code
│   ├── api/         # API routes
│   ├── models/      # Database models
│   ├── schemas/     # Pydantic schemas
│   ├── services/    # Business logic
│   └── database/    # Database connection
├── tests/           # Test files
├── data/            # Database files (gitignored)
└── run.py           # Entry point
```

## Environment Variables

See `.env.example` for all configuration options.

## Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for deployment instructions.

## Legacy Code

The `legacy/` directory contains the previous TypeScript backend implementation.
It is archived and not actively maintained.
```

### Enhanced .env.example

```env
# Julie Backend Configuration

# API Settings
API_TITLE="Julie AI Assistant API"
API_VERSION="2.0"
API_DESCRIPTION="Your Personal AI Assistant"

# Server
HOST="127.0.0.1"
PORT=8000
DEBUG=false
LOG_LEVEL="INFO"

# Database
DATABASE_URL="sqlite:///./data/julie.db"

# Composio Integration
COMPOSIO_API_KEY="your_composio_api_key_here"

# CORS
CORS_ORIGINS="http://localhost:3000,http://127.0.0.1:3000"

# Security
SECRET_KEY="your-secret-key-here-change-in-production"
ALLOWED_HOSTS="localhost,127.0.0.1"

# Rate Limiting
RATE_LIMIT_PER_MINUTE=60

# Logging
LOG_FILE="logs/app.log"
LOG_MAX_SIZE=10485760  # 10MB
LOG_BACKUP_COUNT=5
```

### Production-Ready config.py

```python
"""
Configuration management with environment-based settings
"""
from pydantic_settings import BaseSettings
from functools import lru_cache
from typing import List
import os


class Settings(BaseSettings):
    """Application settings with validation"""
    
    # API Settings
    api_title: str = "Julie AI Assistant API"
    api_version: str = "2.0"
    api_description: str = "Your Personal AI Assistant"
    
    # Server Settings
    host: str = "127.0.0.1"
    port: int = 8000
    debug: bool = False
    log_level: str = "INFO"
    
    # Database
    database_url: str = "sqlite:///./data/julie.db"
    
    # Composio
    composio_api_key: str
    
    # CORS
    cors_origins: List[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]
    
    # Security
    secret_key: str = "change-this-in-production"
    allowed_hosts: List[str] = ["localhost", "127.0.0.1"]
    
    # Rate Limiting
    rate_limit_per_minute: int = 60
    
    # Logging
    log_file: str = "logs/app.log"
    log_max_size: int = 10485760  # 10MB
    log_backup_count: int = 5
    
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
    
    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = False
    
    @property
    def is_production(self) -> bool:
        """Check if running in production"""
        return not self.debug and os.getenv("ENV") == "production"


@lru_cache()
def get_settings() -> Settings:
    """Get cached settings instance"""
    return Settings()
```

## Data Models

No changes to existing data models. They are well-structured.

## Error Handling

### Enhanced Error Handling

Add proper error handling middleware:

```python
from fastapi import Request, status
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException

@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail, "status_code": exc.status_code}
    )

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={"detail": exc.errors(), "body": exc.body}
    )
```

## Testing Strategy

### Test Structure

```
tests/
├── __init__.py
├── conftest.py          # Pytest fixtures
├── test_api/
│   ├── test_auth.py
│   ├── test_chat.py
│   └── test_services.py
├── test_models/
│   └── test_database.py
└── test_services/
    └── test_orchestrator.py
```

### Testing Commands

```bash
# Run all tests
pytest

# Run with coverage
pytest --cov=app --cov-report=html

# Run specific test file
pytest tests/test_api/test_auth.py
```

## Implementation Notes

### Migration Steps

1. **Backup Current State**
   - Create git branch for safety
   - Document current working state

2. **Archive TypeScript Backend**
   - Create `legacy/` directory
   - Move TypeScript files
   - Add archive README

3. **Flatten Python Backend**
   - Move files up one level
   - Update imports if needed
   - Test functionality

4. **Add Production Configs**
   - Enhanced .env.example
   - Production-ready config.py
   - Proper logging setup

5. **Update Documentation**
   - New README
   - API documentation
   - Deployment guide

6. **Clean Up**
   - Remove unnecessary files
   - Update .gitignore
   - Test everything

7. **Prepare for Git Push**
   - Review all changes
   - Ensure no sensitive data
   - Create meaningful commit message

## Performance Considerations

- No performance impact expected
- Cleaner structure may improve maintainability
- Proper logging helps with debugging

## Security Considerations

- Remove any hardcoded credentials
- Ensure .env is in .gitignore
- Validate all environment variables
- Add rate limiting for production
- Implement proper CORS settings
