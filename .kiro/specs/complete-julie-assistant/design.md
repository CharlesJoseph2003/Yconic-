# Design Document

## Overview

This design document outlines the architecture and implementation details for completing the Julie AI Assistant application. The application follows a three-tier architecture with an Electron desktop shell, Next.js frontend, and FastAPI backend. The design focuses on completing missing features while maintaining the existing architecture patterns.

## Architecture

### System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Electron Main Process                    │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │ Secure       │  │ MCP Manager  │  │ Voice Recorder   │  │
│  │ Storage      │  │              │  │                  │  │
│  └──────────────┘  └──────────────┘  └──────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ IPC
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    Next.js Frontend (React)                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │ AppContext   │  │ API Client   │  │ Components       │  │
│  │ (State Mgmt) │  │              │  │ - Chat           │  │
│  │              │  │              │  │ - Tasks          │  │
│  │              │  │              │  │ - Settings       │  │
│  └──────────────┘  └──────────────┘  └──────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ HTTP/REST
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    FastAPI Backend (Python)                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │ API Routes   │  │ Services     │  │ Database         │  │
│  │ - Chat       │  │ - AI Agents  │  │ - SQLite         │  │
│  │ - Tasks      │  │ - OAuth      │  │ - Encrypted Keys │  │
│  │ - API Keys   │  │ - MCP Tools  │  │                  │  │
│  └──────────────┘  └──────────────┘  └──────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### Data Flow

1. **User Interaction** → Frontend Component
2. **Component** → AppContext (State Update)
3. **AppContext** → API Client (HTTP Request)
4. **API Client** → Backend API Route
5. **API Route** → Service Layer (Business Logic)
6. **Service** → Database (Persistence)
7. **Response** ← Reverse flow back to UI

## Components and Interfaces

### 1. Task Management System

#### Backend API Routes (`/api/tasks`)

```python
# New file: packages/backend/app/api/tasks.py

@router.post("/create")
async def create_task(request: TaskCreateRequest):
    """Create a new task"""
    
@router.get("/list/{email}")
async def list_tasks(email: str, status: Optional[str] = None):
    """List tasks with optional status filter"""
    
@router.put("/update/{task_id}")
async def update_task(task_id: str, request: TaskUpdateRequest):
    """Update task status, title, or description"""
    
@router.delete("/delete/{task_id}")
async def delete_task(task_id: str):
    """Delete a task"""
    
@router.post("/create-from-chat")
async def create_task_from_chat(request: TaskFromChatRequest):
    """Create task linked to chat session"""
```

#### Database Model

```python
# packages/backend/app/models/tasks.py

tasks = Table(
    'tasks',
    metadata,
    Column('id', String, primary_key=True),
    Column('user_id', Integer, ForeignKey('users.id')),
    Column('session_id', String, ForeignKey('chat_sessions.session_id'), nullable=True),
    Column('title', String, nullable=False),
    Column('description', Text, nullable=True),
    Column('status', String, default='pending'),  # pending, in-progress, completed
    Column('created_at', DateTime, default=datetime.now),
    Column('updated_at', DateTime, default=datetime.now, onupdate=datetime.now),
    Column('completed_at', DateTime, nullable=True),
)
```

#### Frontend Component

```typescript
// packages/frontend/components/tasks/TaskDialog.tsx
// Modal for creating/editing tasks

interface TaskDialogProps {
  open: boolean
  onClose: () => void
  task?: Task  // If editing
  sessionId?: string  // If creating from chat
}
```

### 2. Enhanced Chat Experience

#### Message Formatting

```typescript
// packages/frontend/components/chat/MessageRenderer.tsx
// Renders markdown, code blocks, and task suggestions

interface MessageRendererProps {
  content: string
  role: 'user' | 'assistant'
  onCreateTask?: (title: string, description: string) => void
}
```

#### Error Handling

```typescript
// packages/frontend/lib/api/errorHandler.ts

export class ApiError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public details?: any
  ) {}
}

export function handleApiError(error: any): string {
  if (error.statusCode === 400 && error.message.includes('API key')) {
    return 'API key issue. Please check your settings.'
  }
  // ... more error handling
}
```

#### Session Management

```typescript
// packages/frontend/components/chat/SessionSidebar.tsx
// Lists previous chat sessions

interface SessionSidebarProps {
  sessions: ChatSession[]
  currentSessionId: string | null
  onSelectSession: (sessionId: string) => void
  onNewSession: () => void
}
```

### 3. Google Workspace Integration

#### OAuth Flow

```python
# packages/backend/app/api/oauth.py

@router.get("/google/authorize")
async def google_authorize(email: str):
    """Initiate Google OAuth flow"""
    # Return authorization URL
    
@router.get("/google/callback")
async def google_callback(code: str, state: str):
    """Handle OAuth callback"""
    # Exchange code for tokens
    # Store encrypted tokens
    
@router.post("/google/refresh")
async def refresh_google_token(email: str):
    """Refresh expired access token"""
```

#### Service Connections Model

```python
# packages/backend/app/models/connections.py

service_connections = Table(
    'service_connections',
    metadata,
    Column('id', Integer, primary_key=True),
    Column('user_id', Integer, ForeignKey('users.id')),
    Column('service', String),  # gmail, calendar, drive
    Column('encrypted_access_token', Text),
    Column('encrypted_refresh_token', Text),
    Column('token_expires_at', DateTime),
    Column('scopes', JSON),
    Column('is_active', Boolean, default=True),
    Column('created_at', DateTime, default=datetime.now),
)
```

#### Frontend Component

```typescript
// packages/frontend/components/connectors/GoogleOAuthButton.tsx

interface GoogleOAuthButtonProps {
  service: 'gmail' | 'calendar' | 'drive'
  onSuccess: () => void
}
```

### 4. MCP Server Management

#### Backend MCP Proxy

```python
# packages/backend/app/api/mcp.py

@router.get("/servers/list")
async def list_mcp_servers():
    """List configured MCP servers from Electron"""
    
@router.post("/servers/call-tool")
async def call_mcp_tool(request: MCPToolRequest):
    """Proxy tool call to Electron MCP manager"""
```

#### Electron MCP Manager Enhancement

```javascript
// packages/electron/mcp/MCPManager.js

class MCPManager {
  async listServers() {
    // Return configured servers with status
  }
  
  async testConnection(serverName) {
    // Test MCP server connection
  }
  
  async callTool(serverName, toolName, args) {
    // Execute tool and return result
  }
}
```

#### Frontend Component

```typescript
// packages/frontend/components/connectors/MCPServerCard.tsx

interface MCPServerCardProps {
  server: MCPServer
  onToggle: (enabled: boolean) => void
  onTest: () => void
  onRemove: () => void
}
```

### 5. Onboarding Experience

#### Onboarding State Management

```typescript
// packages/frontend/lib/onboarding.ts

export interface OnboardingState {
  completed: boolean
  currentStep: number
  skipped: boolean
  apiKeyConfigured: boolean
}

export function getOnboardingState(): OnboardingState
export function setOnboardingComplete(): void
export function shouldShowOnboarding(): boolean
```

#### Onboarding Wizard Component

```typescript
// packages/frontend/components/onboarding/OnboardingWizard.tsx

interface OnboardingStep {
  title: string
  description: string
  component: React.ComponentType
  canSkip: boolean
  validate?: () => Promise<boolean>
}

const steps: OnboardingStep[] = [
  { title: 'Welcome', ... },
  { title: 'Add API Key', ... },
  { title: 'Test Connection', ... },
  { title: 'Ready to Go', ... },
]
```

### 6. Settings Persistence

#### Backend Settings API

```python
# packages/backend/app/api/settings.py

@router.get("/get/{email}")
async def get_settings(email: str):
    """Get user settings"""
    
@router.post("/update")
async def update_settings(request: SettingsUpdateRequest):
    """Update user settings"""
    
@router.post("/export")
async def export_settings(email: str):
    """Export all user data"""
```

#### Settings Model

```python
# packages/backend/app/models/settings.py

user_settings = Table(
    'user_settings',
    metadata,
    Column('id', Integer, primary_key=True),
    Column('user_id', Integer, ForeignKey('users.id'), unique=True),
    Column('theme', String, default='system'),
    Column('notifications_enabled', Boolean, default=True),
    Column('notification_task_completion', Boolean, default=True),
    Column('notification_api_errors', Boolean, default=True),
    Column('language', String, default='en'),
    Column('updated_at', DateTime, default=datetime.now, onupdate=datetime.now),
)
```

### 7. Voice Input Support

#### Electron Voice Recorder

```javascript
// packages/electron/voice/VoiceRecorder.js

class VoiceRecorder {
  async startRecording() {
    // Start audio capture
  }
  
  async stopRecording() {
    // Stop and return audio buffer
  }
  
  async transcribe(audioBuffer, apiKey) {
    // Use Whisper API for transcription
  }
}
```

#### Frontend Voice Button

```typescript
// packages/frontend/components/chat/VoiceInputButton.tsx

interface VoiceInputButtonProps {
  onTranscript: (text: string) => void
  disabled: boolean
}
```

### 8. Data Export

#### Export Service

```python
# packages/backend/app/services/export.py

async def export_user_data(
    user_id: int,
    include_chat: bool = True,
    include_tasks: bool = True,
    date_from: Optional[datetime] = None,
    date_to: Optional[datetime] = None
) -> dict:
    """Export user data as JSON"""
```

#### Frontend Export Dialog

```typescript
// packages/frontend/components/settings/ExportDialog.tsx

interface ExportOptions {
  includeChat: boolean
  includeTasks: boolean
  dateRange?: { from: Date; to: Date }
}
```

## Data Models

### Complete Database Schema

```sql
-- Users
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    entity_id TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- API Keys (existing)
CREATE TABLE api_keys (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    provider TEXT NOT NULL,
    encrypted_key TEXT NOT NULL,
    masked_key TEXT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_tested TIMESTAMP,
    test_result_success BOOLEAN,
    test_result_message TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Chat Sessions (existing)
CREATE TABLE chat_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    session_id TEXT UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Chat Messages (existing)
CREATE TABLE chat_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (session_id) REFERENCES chat_sessions(session_id)
);

-- Tasks (NEW)
CREATE TABLE tasks (
    id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    session_id TEXT,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (session_id) REFERENCES chat_sessions(session_id)
);

-- Service Connections (NEW)
CREATE TABLE service_connections (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    service TEXT NOT NULL,
    encrypted_access_token TEXT NOT NULL,
    encrypted_refresh_token TEXT,
    token_expires_at TIMESTAMP,
    scopes TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- User Settings (NEW)
CREATE TABLE user_settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER UNIQUE NOT NULL,
    theme TEXT DEFAULT 'system',
    notifications_enabled BOOLEAN DEFAULT TRUE,
    notification_task_completion BOOLEAN DEFAULT TRUE,
    notification_api_errors BOOLEAN DEFAULT TRUE,
    language TEXT DEFAULT 'en',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Indexes for performance
CREATE INDEX idx_tasks_user_id ON tasks(user_id);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_session_id ON tasks(session_id);
CREATE INDEX idx_service_connections_user_id ON service_connections(user_id);
CREATE INDEX idx_chat_messages_session_id ON chat_messages(session_id);
```

## Error Handling

### Error Types

1. **API Key Errors**
   - Missing key
   - Invalid key
   - Expired key
   - Rate limit exceeded

2. **Network Errors**
   - Backend unreachable
   - Timeout
   - Connection refused

3. **Validation Errors**
   - Invalid input
   - Missing required fields
   - Format errors

4. **Database Errors**
   - Connection failed
   - Query failed
   - Constraint violation

### Error Response Format

```typescript
interface ErrorResponse {
  success: false
  error: {
    code: string
    message: string
    details?: any
    action?: {
      label: string
      route: string
    }
  }
}
```

### Frontend Error Handling Strategy

```typescript
// Centralized error handler
export function handleError(error: any, context: string) {
  // Log to console in development
  if (process.env.NODE_ENV === 'development') {
    console.error(`[${context}]`, error)
  }
  
  // Show user-friendly toast
  toast({
    title: 'Error',
    description: getUserFriendlyMessage(error),
    variant: 'destructive',
    action: getErrorAction(error)
  })
  
  // Track error (if analytics enabled)
  trackError(error, context)
}
```

## Testing Strategy

### Unit Tests

1. **Backend**
   - API route handlers
   - Database models
   - Encryption/decryption functions
   - OAuth token management

2. **Frontend**
   - Component rendering
   - State management (AppContext)
   - API client functions
   - Utility functions

### Integration Tests

1. **API Integration**
   - Full request/response cycles
   - Database operations
   - Error handling

2. **UI Integration**
   - User flows (create task, send message)
   - Form submissions
   - Navigation

### E2E Tests

1. **Critical Paths**
   - Onboarding flow
   - Add API key → Test → Chat
   - Create task from chat
   - Connect Google service

### Manual Testing Checklist

1. **Onboarding**
   - [ ] First-time user sees wizard
   - [ ] Can skip onboarding
   - [ ] Can complete all steps
   - [ ] Wizard doesn't show again after completion

2. **API Keys**
   - [ ] Add key for each provider
   - [ ] Test connection
   - [ ] Edit key name
   - [ ] Delete key
   - [ ] Multiple keys per provider

3. **Chat**
   - [ ] Send message
   - [ ] Receive response
   - [ ] Create new session
   - [ ] Load previous session
   - [ ] Error handling for missing key

4. **Tasks**
   - [ ] Create task manually
   - [ ] Create task from chat
   - [ ] Update task status
   - [ ] Edit task
   - [ ] Delete task
   - [ ] Filter by status

5. **Settings**
   - [ ] Change theme
   - [ ] Update notifications
   - [ ] Export data
   - [ ] Settings persist

6. **Voice Input**
   - [ ] Start recording
   - [ ] Stop recording
   - [ ] Transcription works
   - [ ] Text populates input

## Performance Considerations

### Frontend Optimizations

1. **Code Splitting**
   - Lazy load heavy components
   - Route-based splitting

2. **State Management**
   - Memoize expensive computations
   - Debounce user inputs
   - Optimize re-renders

3. **Data Loading**
   - Implement pagination for chat history
   - Virtual scrolling for long lists
   - Prefetch common data

### Backend Optimizations

1. **Database**
   - Add indexes on frequently queried columns
   - Use connection pooling
   - Implement caching for settings

2. **API**
   - Rate limiting
   - Request validation
   - Response compression

3. **AI Calls**
   - Stream responses when possible
   - Implement timeout handling
   - Cache common responses

## Security Considerations

### Data Protection

1. **API Keys**
   - Encrypted at rest using Fernet
   - Never logged or exposed in responses
   - Masked in UI

2. **OAuth Tokens**
   - Encrypted storage
   - Automatic refresh
   - Secure token exchange

3. **User Data**
   - SQLite database with proper permissions
   - No sensitive data in logs
   - Export includes encryption option

### Application Security

1. **Electron**
   - Context isolation enabled
   - Node integration disabled in renderer
   - Sandbox enabled
   - CSP headers

2. **API**
   - CORS properly configured
   - Input validation
   - SQL injection prevention (parameterized queries)
   - Rate limiting

## Deployment Considerations

### Development

- Hot reload for frontend
- Backend auto-restart on changes
- SQLite database in local directory

### Production

- Static frontend build
- Compiled backend
- Packaged Electron app
- Database in user data directory
- Proper error logging
- Update mechanism

## Migration Strategy

Since we're adding new features to an existing codebase:

1. **Database Migrations**
   - Create migration script for new tables
   - Preserve existing data
   - Add indexes

2. **API Versioning**
   - Maintain backward compatibility
   - Add new endpoints without breaking existing ones

3. **Frontend Updates**
   - Progressive enhancement
   - Feature flags for new features
   - Graceful degradation

## Future Enhancements

1. **Multi-language Support**
   - i18n framework
   - Translation files
   - Language selector

2. **Collaboration Features**
   - Share chat sessions
   - Team workspaces
   - Shared tasks

3. **Advanced AI Features**
   - Custom agents
   - Tool creation
   - Workflow automation

4. **Mobile App**
   - React Native version
   - Sync with desktop
   - Push notifications
