# Yconic Backend-Frontend Integration Guide

This guide shows how to run the integrated system with FastAPI backend and Next.js frontend.

## Architecture

- **Backend**: FastAPI with Composio integration for Google Workspace services
- **Frontend**: Next.js with React for chat interface
- **Database**: SQLite for user and session management
- **Agent**: OpenAI-powered agent with smolagents orchestrator

## Prerequisites

1. Python 3.9+ installed
2. Node.js 18+ installed
3. Composio API key (already configured)
4. OpenAI API key (already configured)

## Setup Instructions

### 1. Backend Setup

```bash
# Navigate to the project root
cd /path/to/Yconic-

# Install Python dependencies
pip install -r requirements.txt

# The backend files should be in the root:
# - smol_orchestrator.py (agent orchestrator)
# - fastapi_app.py (API server)
# - agents.py (if exists)

# Start the FastAPI backend
python fastapi_app.py
```

The backend will start on **http://127.0.0.1:8000**

### 2. Frontend Setup

```bash
# Navigate to frontend package
cd packages/frontend

# Install dependencies (if not already installed)
npm install

# Start the Next.js dev server
npm run dev
```

The frontend will start on **http://localhost:3000**

## Using the Application

### Step 1: Sign Up

1. Open http://localhost:3000
2. Enter your email address
3. Click "Get Started"
4. You'll be redirected to the chat page

### Step 2: Connect Google Services

1. Click on "Connectors" in the sidebar
2. Click the "Google Services" tab
3. For each service you want to use (Gmail, Calendar, Drive, etc.):
   - Click "Connect"
   - A popup window will open with Google OAuth
   - Sign in and authorize the app
   - Close the popup when done
4. The service will show as "Connected"

### Step 3: Start Chatting

1. Go to the "Chat" page
2. Type your request, for example:
   - "Send an email to john@example.com"
   - "Create a meeting tomorrow at 2pm"
   - "List my last 10 emails"
   - "Create a document called 'Notes'"
3. The AI agent will use the appropriate Google service to complete your request
4. Conversation history is saved per session

## Backend API Endpoints

### User Management
- `POST /signup` - Create a new user account
- `GET /services/{email}` - Get connected services for user

### Service Connection
- `POST /connect/{service}` - Get OAuth URL for service connection
- `DELETE /disconnect/{service}` - Disconnect a service

### Chat
- `POST /chat` - Send a chat message (with session memory)
- `POST /query` - One-time query (stateless)
- `GET /chat/sessions/{email}` - Get all chat sessions
- `GET /chat/history/{session_id}` - Get session history

### Health Check
- `GET /` - API health and info

## Environment Variables

### Backend (.env in root)
```bash
COMPOSIO_API_KEY=ak_JlLjwjKl_CaU-e20aIoV
OPENAI_API_KEY=your_openai_key
DATABASE_URL=sqlite:///./users.db
```

### Frontend (packages/frontend/.env.local)
```bash
NEXT_PUBLIC_BACKEND_URL=http://127.0.0.1:8000
NEXT_PUBLIC_APP_NAME=Yconic
NEXT_PUBLIC_OPENAI_API_KEY=your_openai_key
```

## Available Google Services

1. **Gmail** - Email management
   - Send emails
   - Read and search emails
   - Reply to threads
   - Create drafts

2. **Google Calendar** - Event management
   - Create/update/delete events
   - Schedule meetings
   - Find free slots

3. **Google Drive** - File management
   - List and find files
   - Create/delete files and folders
   - Share files and manage permissions

4. **Google Docs** - Document editing
   - Create documents
   - Read document content
   - Update documents

5. **Google Sheets** - Spreadsheet operations
   - Create spreadsheets
   - Read/update cells
   - Format and calculate data

6. **Google Tasks** - Task management
   - Create/update tasks
   - List tasks
   - Mark tasks complete

7. **Google Meet** - Meeting links
   - Create meeting links
   - Schedule video calls

## Troubleshooting

### Backend Issues

**Database not found:**
```bash
# The database will be created automatically on first run
# If issues persist, delete users.db and restart
rm users.db
python fastapi_app.py
```

**Import errors:**
```bash
pip install --upgrade -r requirements.txt
```

### Frontend Issues

**Connection refused:**
- Make sure backend is running on port 8000
- Check NEXT_PUBLIC_BACKEND_URL in .env.local

**OAuth popup blocked:**
- Allow popups in your browser for localhost:3000
- Try again after allowing popups

**"User not found" error:**
- Clear localStorage: Open DevTools → Application → Storage → Clear
- Sign up again with your email

## Development Notes

### Adding New Services

1. Add service to `AUTH_CONFIGS` in `fastapi_app.py`
2. Add service to `GOOGLE_SERVICES` in `GoogleServicesConnector.tsx`
3. Create tool in `smol_orchestrator.py` if needed

### Database Schema

- **users**: `id`, `email`, `entity_id`, `created_at`
- **connections**: `id`, `user_id`, `service_name`, `composio_connection_id`, `connected_at`
- **chat_sessions**: `id`, `user_id`, `session_id`, `created_at`, `updated_at`
- **chat_messages**: `id`, `session_id`, `role`, `content`, `created_at`

## Testing the Integration

1. **Signup Test**:
   ```bash
   curl -X POST http://127.0.0.1:8000/signup \
     -H "Content-Type: application/json" \
     -d '{"email": "test@example.com"}'
   ```

2. **Connect Service Test**:
   ```bash
   curl -X POST http://127.0.0.1:8000/connect/gmail \
     -H "Content-Type: application/json" \
     -d '{"email": "test@example.com", "service": "gmail"}'
   ```

3. **Chat Test**:
   ```bash
   curl -X POST http://127.0.0.1:8000/chat \
     -H "Content-Type: application/json" \
     -d '{"email": "test@example.com", "message": "List my last 5 emails"}'
   ```

## Next Steps

- Add more Google services (Classroom, GitHub)
- Implement chat history sidebar
- Add streaming responses
- Deploy to production
- Add user authentication (OAuth)
- Implement rate limiting

## Support

For issues or questions, check:
- Backend logs in terminal
- Frontend console in browser DevTools
- Network tab to see API calls
