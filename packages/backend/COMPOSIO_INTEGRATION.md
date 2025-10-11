# Composio Integration Guide

This document explains the Composio integration implemented following the [official Composio quickstart documentation](https://docs.composio.dev/docs/quickstart).

## Overview

Julie AI Assistant uses Composio to:
- Connect users to Google Workspace services (Gmail, Calendar, Drive, etc.)
- Execute authenticated actions on behalf of users
- Provide AI agents with real tools to accomplish tasks

## Architecture

```
┌─────────────────┐
│   Frontend      │
│   (React)       │
└────────┬────────┘
         │ HTTP
         ▼
┌─────────────────┐
│   FastAPI       │
│   Backend       │
├─────────────────┤
│ ComposioService │──────────┐
└────────┬────────┘          │
         │                   │
         ▼                   ▼
┌─────────────────┐    ┌──────────────┐
│   Composio API  │    │  OpenAI API  │
└─────────────────┘    └──────────────┘
```

## Implementation

### 1. Service Manager (`app/services/composio_service.py`)

The `ComposioService` class encapsulates all Composio functionality:

```python
from app.services.composio_service import ComposioService

# Initialize
composio = ComposioService(api_key="your_composio_key")

# Authorize a toolkit
connection = composio.authorize_toolkit(
    user_id="user@example.com",
    toolkit="gmail"
)
print(f"Visit: {connection.redirect_url}")

# Get available tools
tools = composio.get_all_tools(user_id="user@example.com")

# Execute with AI
result = composio.execute_agent_with_tools(
    user_id="user@example.com",
    message="Send email to john@example.com",
    toolkits=["gmail"]
)
```

### 2. API Endpoints

#### Connect a Service
```bash
POST /connect/{service}
Content-Type: application/json

{
  "email": "user@example.com",
  "service": "gmail"
}
```

**Response:**
```json
{
  "auth_url": "https://backend.composio.dev/api/v3/s/...",
  "message": "Please visit the auth_url to connect gmail...",
  "service": "gmail"
}
```

#### Get Connected Services
```bash
GET /services/{email}
```

**Response:**
```json
{
  "email": "user@example.com",
  "connected_services": [
    {
      "service": "gmail",
      "status": "active",
      "connected_at": "2025-01-11T..."
    }
  ]
}
```

#### Get Available Tools
```bash
GET /services/tools/{email}
```

**Response:**
```json
{
  "email": "user@example.com",
  "tools_count": 25,
  "tools": [...]
}
```

#### Execute Action
```bash
POST /services/execute
Content-Type: application/json

{
  "email": "user@example.com",
  "message": "Send an email to john@example.com saying hello",
  "toolkits": ["gmail"]
}
```

## Supported Services

Currently configured services (see `app/config.py`):

- **Gmail** - Send/receive emails, manage threads
- **Google Calendar** - Create/manage events
- **Google Drive** - File management
- **Google Docs** - Document editing
- **Google Sheets** - Spreadsheet operations
- **Google Tasks** - Task management
- **Google Meet** - Meeting creation
- **GitHub** - Repository operations
- **Google Classroom** - Class management

## User Flow

1. **User clicks "Connect Gmail" in frontend**
   ```
   Frontend → POST /connect/gmail
   ```

2. **Backend creates authorization link**
   ```python
   connection = composio.authorize_toolkit(
       user_id=email,
       toolkit="gmail"
   )
   ```

3. **Frontend opens auth_url in browser**
   - User completes OAuth flow
   - Composio handles callback automatically

4. **User can now use Gmail tools**
   ```python
   tools = composio.get_tools(email, ["GMAIL"])
   # Tools available for AI agent
   ```

## Configuration

### Environment Variables

Add to `.env`:
```env
COMPOSIO_API_KEY=your_composio_api_key
OPENAI_API_KEY=your_openai_api_key  # Optional, for AI features
```

### Settings (`app/config.py`)

```python
class Settings(BaseSettings):
    composio_api_key: str
    
    auth_configs: dict = {
        "gmail": "ac_2rRGkiYox5z-",
        "calendar": "ac_7SwRZf9IhNOk",
        # ...
    }
```

## Integration with Chat

The chat endpoint can automatically use Composio tools:

```python
# In chat.py
from app.services.composio_service import composio_service

# Get user's available tools
tools = composio_service.get_all_tools(user_email)

# Add to OpenAI chat completion
completion = openai.chat.completions.create(
    model="gpt-4o-mini",
    messages=messages,
    tools=tools  # Composio tools
)

# Handle tool calls
result = composio_service.handle_tool_calls(
    user_id=user_email,
    response=completion
)
```

## Testing

### Test Connection Flow
```bash
# 1. Request connection
curl -X POST http://127.0.0.1:8000/connect/gmail \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","service":"gmail"}'

# 2. Visit the auth_url returned

# 3. Check connected services
curl http://127.0.0.1:8000/services/test@example.com
```

### Test Tool Execution
```bash
curl -X POST http://127.0.0.1:8000/services/execute \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "message": "List my recent emails",
    "toolkits": ["gmail"]
  }'
```

## Error Handling

The implementation includes comprehensive error handling:

1. **Missing Services**: Returns 404 if service not supported
2. **Failed Connections**: Returns 500 with error details
3. **No Tools Available**: Gracefully informs user to connect services first
4. **API Failures**: Falls back to database when Composio API unavailable

## Best Practices

1. **User IDs**: Always use consistent user identifiers (email addresses)
2. **Toolkit Names**: Uppercase in Composio API (handled automatically in our service)
3. **Error Messages**: Provide clear, actionable error messages to users
4. **OAuth Completion**: Don't poll - let Composio handle the callback
5. **Tool Selection**: Only fetch tools for connected services to optimize performance

## Next Steps

- [ ] Add webhook endpoint for connection status updates
- [ ] Implement connection health monitoring
- [ ] Add rate limiting for tool executions
- [ ] Create UI for managing connected services
- [ ] Add analytics for tool usage

## References

- [Composio Official Docs](https://docs.composio.dev/)
- [Composio Quickstart](https://docs.composio.dev/docs/quickstart)
- [Python SDK Reference](https://docs.composio.dev/sdk-reference/python/python-sdk-reference)
- [OpenAI Function Calling](https://platform.openai.com/docs/guides/function-calling)

## Support

For issues or questions:
1. Check the [Composio documentation](https://docs.composio.dev/)
2. Review backend logs in `logs/backend.log`
3. Test endpoints using FastAPI Swagger UI at `http://127.0.0.1:8000/docs`
