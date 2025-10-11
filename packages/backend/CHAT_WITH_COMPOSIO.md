# Chat with Composio Integration

This document explains how the chat endpoint integrates with Composio to enable AI-powered actions using connected services.

## Overview

The chat endpoint (`/chat/chat`) now automatically detects and uses Composio tools when users have connected services. This allows the AI to perform real actions like:
- 📧 Sending emails via Gmail
- 📅 Creating calendar events
- 📁 Managing files in Google Drive
- 📝 Editing documents
- And more...

## How It Works

### 1. Tool Discovery

When a user sends a chat message, the system:
1. Checks if the user has connected any services (via Composio)
2. Fetches available tools for those services
3. Passes the tools to OpenAI's chat completion API

```python
# Get user's connected tools
entity_id = user['entity_id']
tools = composio_service.get_all_tools(entity_id)

# Pass to OpenAI
completion = openai.chat.completions.create(
    model="gpt-4o-mini",
    messages=messages,
    tools=tools  # Composio tools!
)
```

### 2. Tool Execution

If the AI decides to use a tool:
1. OpenAI returns tool_calls in the response
2. Composio's `handle_tool_calls()` executes the actions
3. Results are returned to the user

```python
if completion.choices[0].message.tool_calls:
    result = composio_service.handle_tool_calls(
        user_id=entity_id,
        response=completion
    )
```

### 3. Intelligent Behavior

The AI is given a system prompt that tells it:
- It has access to real tools
- It should use tools when users request actions
- It should be helpful and confirm sensitive operations

## Example Conversations

### With Connected Gmail

**User:** "Send an email to john@example.com saying hello"

**AI:** *Uses GMAIL_SEND_EMAIL tool*
"I've sent the email to john@example.com with the message 'hello'."

### Without Connected Services

**User:** "Send an email to john@example.com"

**AI:** "I don't have access to your email services yet. Would you like to connect your Gmail account to enable this feature?"

## API Endpoint

```http
POST /chat/chat
Content-Type: application/json

{
  "email": "user@example.com",
  "message": "Send an email to john@example.com",
  "session_id": "optional-session-id"
}
```

### Response with Tool Usage

```json
{
  "session_id": "abc-123",
  "message": "Send an email to john@example.com",
  "response": "I've sent the email successfully!",
  "history": [
    {"role": "user", "content": "Send an email..."},
    {"role": "assistant", "content": "I've sent the email..."}
  ]
}
```

## Features

### ✅ Automatic Tool Integration
- No manual configuration needed
- Tools automatically available when services are connected
- Graceful fallback when no tools are available

### ✅ Conversation Memory
- Full conversation history maintained
- Context-aware responses
- Multi-turn tool interactions

### ✅ Error Handling
- Handles tool execution failures gracefully
- Provides clear error messages to users
- Falls back to regular chat if tools fail

### ✅ Smart System Prompts
- AI understands it has real capabilities
- Confirms before sensitive actions
- Helpful and accurate responses

## Implementation Details

### Chat Flow

```
User Message
    ↓
Check for API Key
    ↓
Load Conversation History
    ↓
Fetch Composio Tools → [If user has connected services]
    ↓
Add System Prompt → [If tools available]
    ↓
OpenAI Chat Completion (with tools)
    ↓
Tool Calls? → Yes → Execute via Composio → Get Result
    ↓         ↘ No
Store Response
    ↓
Return to User
```

### Code Structure

```python
# chat.py
@router.post("/chat")
async def chat(request: ChatRequest):
    # 1. Get or create user
    # 2. Validate API key
    # 3. Load conversation history
    
    # 4. Get Composio tools
    composio_svc = get_composio_service()
    tools = composio_svc.get_all_tools(user_entity_id)
    
    # 5. Build messages with system prompt
    if tools:
        messages = [system_message] + conversation_history
    
    # 6. Call OpenAI with tools
    completion = openai.chat.completions.create(
        model="gpt-4o-mini",
        messages=messages,
        tools=tools if tools else None
    )
    
    # 7. Handle tool calls
    if completion.choices[0].message.tool_calls:
        result = composio_svc.handle_tool_calls(...)
```

## Configuration

### Required Settings

1. **User API Key** - User must add OpenAI or Anthropic key in settings
2. **Connected Services** - User must connect services via `/connect/{service}`
3. **Composio API Key** - Set in backend config

### Environment Variables

```env
COMPOSIO_API_KEY=your_composio_key
# User's OpenAI key is stored encrypted in database
```

## Testing

### 1. Connect a Service

```bash
curl -X POST http://127.0.0.1:8000/connect/gmail \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","service":"gmail"}'
```

Visit the returned `auth_url` to authorize.

### 2. Add API Key

Go to Settings → API Keys and add your OpenAI API key.

### 3. Test Chat

```bash
curl -X POST http://127.0.0.1:8000/chat/chat \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "message": "List my recent emails"
  }'
```

### 4. Check Logs

```bash
tail -f logs/backend.log | grep "📱"
# 📱 Found 25 Composio tools for user@example.com
# 🔧 Tool execution result: ...
```

## Supported Providers

### ✅ OpenAI
- Fully integrated with Composio tools
- Function calling support
- Tool execution handling

### ⚠️ Anthropic
- Not yet integrated with Composio
- Falls back to standard chat
- Future enhancement planned

## Troubleshooting

### No Tools Available

**Error:** `⚠️ Could not fetch Composio tools`

**Solutions:**
1. Ensure user has connected at least one service
2. Check Composio API key is valid
3. Verify user entity_id is correct

### Tool Execution Failed

**Error:** `❌ Tool execution failed: ...`

**Solutions:**
1. Check service connection is still active
2. Verify user has proper permissions
3. Review tool parameters in logs

### API Key Missing

**Error:** `No API key found. Please add an OpenAI or Anthropic API key`

**Solution:** User needs to add their API key in Settings → API Keys

## Best Practices

1. **Always Check Tool Availability**
   - Don't assume tools are available
   - Provide helpful messages when services aren't connected

2. **Handle Errors Gracefully**
   - Catch and log tool execution errors
   - Provide actionable error messages to users

3. **Optimize Tool Fetching**
   - Cache tools when possible
   - Only fetch for connected services

4. **Monitor Usage**
   - Log tool executions
   - Track success/failure rates
   - Monitor API costs

## Future Enhancements

- [ ] Add Anthropic provider support
- [ ] Implement tool usage analytics
- [ ] Add tool execution confirmation UI
- [ ] Support for custom tool filtering
- [ ] Multi-step tool workflows
- [ ] Tool usage limits and quotas

## References

- [Composio OpenAI Provider Docs](https://docs.composio.dev/providers/openai)
- [OpenAI Function Calling](https://platform.openai.com/docs/guides/function-calling)
- [Composio Tools Documentation](https://docs.composio.dev/docs/tools)

## Support

For issues:
1. Check backend logs for detailed error messages
2. Test with `/services/tools/{email}` to verify tools are available
3. Review Composio dashboard for connection status
4. Test individual tools with `/services/execute` endpoint
