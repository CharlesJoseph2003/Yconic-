# Implementation Plan

- [ ] 1. Set up database models and migrations for new features
  - Create tasks table model in `packages/backend/app/models/tasks.py`
  - Create service_connections table model in `packages/backend/app/models/connections.py`
  - Create user_settings table model in `packages/backend/app/models/settings.py`
  - Create database migration script to add new tables
  - Update `packages/backend/app/models/__init__.py` to include new models
  - _Requirements: 1.2, 3.2, 7.2_

- [ ] 2. Implement backend API for task management
  - [ ] 2.1 Create task API routes
    - Create `packages/backend/app/api/tasks.py` with CRUD endpoints
    - Implement POST `/api/tasks/create` endpoint
    - Implement GET `/api/tasks/list/{email}` with status filtering
    - Implement PUT `/api/tasks/update/{task_id}` endpoint
    - Implement DELETE `/api/tasks/delete/{task_id}` endpoint
    - Implement POST `/api/tasks/create-from-chat` for chat-linked tasks
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

  - [ ] 2.2 Create task schemas
    - Create `packages/backend/app/schemas/tasks.py` with Pydantic models
    - Define TaskCreateRequest, TaskUpdateRequest, TaskResponse schemas
    - _Requirements: 1.1, 1.2, 1.3, 1.4_

  - [ ] 2.3 Register task routes in main app
    - Update `packages/backend/app/main.py` to include task router
    - _Requirements: 1.1_

- [ ] 3. Implement frontend task management UI
  - [ ] 3.1 Create task API client functions
    - Add task CRUD functions to `packages/frontend/lib/api/client.ts`
    - Implement createTask, listTasks, updateTask, deleteTask functions
    - _Requirements: 1.1, 1.2, 1.3, 1.4_

  - [ ] 3.2 Create task dialog component
    - Create `packages/frontend/components/tasks/TaskDialog.tsx`
    - Implement form for creating/editing tasks
    - Add validation for title and description
    - _Requirements: 1.1, 1.4_

  - [ ] 3.3 Enhance TaskManager component
    - Update `packages/frontend/components/tasks/TaskManager.tsx`
    - Add "Add Task" button that opens TaskDialog
    - Implement inline status editing
    - Add edit and delete actions
    - Connect to backend API
    - _Requirements: 1.1, 1.2, 1.3, 1.4_

  - [ ] 3.4 Update AppContext for task operations
    - Update `packages/frontend/contexts/AppContext.tsx`
    - Ensure task operations sync with backend
    - _Requirements: 1.2, 1.3, 1.4_

- [ ] 4. Enhance chat experience with better error handling
  - [ ] 4.1 Create error handling utilities
    - Create `packages/frontend/lib/api/errorHandler.ts`
    - Implement ApiError class and error mapping functions
    - Add user-friendly error messages for common errors
    - _Requirements: 2.2, 6.1, 6.4_

  - [ ] 4.2 Create message renderer component
    - Create `packages/frontend/components/chat/MessageRenderer.tsx`
    - Implement markdown rendering with react-markdown
    - Add syntax highlighting for code blocks
    - Style lists and formatting
    - _Requirements: 2.3_

  - [ ] 4.3 Add loading states to chat
    - Update `packages/frontend/app/chat/page.tsx`
    - Add loading spinner while waiting for response
    - Implement typing indicator
    - _Requirements: 2.1_

  - [ ] 4.4 Implement session management UI
    - Create `packages/frontend/components/chat/SessionSidebar.tsx`
    - Display list of previous sessions
    - Add "New Chat" button
    - Implement session selection
    - _Requirements: 2.4, 2.5_

  - [ ] 4.5 Add task creation from chat
    - Update MessageRenderer to detect task suggestions
    - Add quick action buttons to create tasks from AI responses
    - Link created tasks to chat session
    - _Requirements: 2.6, 1.5_

- [ ] 5. Implement settings persistence
  - [ ] 5.1 Create settings API routes
    - Create `packages/backend/app/api/settings.py`
    - Implement GET `/api/settings/get/{email}` endpoint
    - Implement POST `/api/settings/update` endpoint
    - _Requirements: 7.1, 7.2, 7.3_

  - [ ] 5.2 Create settings schemas
    - Create `packages/backend/app/schemas/settings.py`
    - Define SettingsResponse and SettingsUpdateRequest schemas
    - _Requirements: 7.2_

  - [ ] 5.3 Update settings page to persist changes
    - Update `packages/frontend/app/settings/page.tsx`
    - Connect theme changes to backend API
    - Connect notification preferences to backend API
    - Load settings on page mount
    - _Requirements: 7.1, 7.2, 7.3_

  - [ ] 5.4 Register settings routes
    - Update `packages/backend/app/main.py` to include settings router
    - _Requirements: 7.2_

- [ ] 6. Implement onboarding wizard
  - [ ] 6.1 Create onboarding state management
    - Create `packages/frontend/lib/onboarding.ts`
    - Implement functions to check and update onboarding status
    - Use localStorage for persistence
    - _Requirements: 5.1, 5.3, 5.4_

  - [ ] 6.2 Create onboarding wizard component
    - Create `packages/frontend/components/onboarding/OnboardingWizard.tsx`
    - Implement multi-step wizard UI
    - Add welcome step
    - Add API key setup step
    - Add connection test step
    - Add completion step
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

  - [ ] 6.3 Integrate onboarding into app layout
    - Update `packages/frontend/app/layout.tsx`
    - Show onboarding wizard on first launch
    - Add reminder banner if skipped
    - _Requirements: 5.1, 5.4, 5.5_

- [ ] 7. Implement Google Workspace OAuth integration
  - [ ] 7.1 Create OAuth backend routes
    - Create `packages/backend/app/api/oauth.py`
    - Implement GET `/api/oauth/google/authorize` endpoint
    - Implement GET `/api/oauth/google/callback` endpoint
    - Implement POST `/api/oauth/google/refresh` endpoint
    - Add Google OAuth client configuration
    - _Requirements: 3.1, 3.2, 3.5_

  - [ ] 7.2 Create OAuth schemas
    - Create `packages/backend/app/schemas/oauth.py`
    - Define OAuthRequest and OAuthResponse schemas
    - _Requirements: 3.1, 3.2_

  - [ ] 7.3 Implement token storage and encryption
    - Update service_connections model to store encrypted tokens
    - Implement token refresh logic
    - _Requirements: 3.2, 3.5_

  - [ ] 7.4 Create Google OAuth button component
    - Create `packages/frontend/components/connectors/GoogleOAuthButton.tsx`
    - Implement OAuth flow initiation
    - Handle callback and token storage
    - _Requirements: 3.1, 3.2_

  - [ ] 7.5 Update GoogleServicesConnector component
    - Update `packages/frontend/components/connectors/GoogleServicesConnector.tsx`
    - Add OAuth buttons for Gmail, Calendar, Drive
    - Display connected services
    - Add disconnect functionality
    - _Requirements: 3.1, 3.2, 3.3, 3.4_

  - [ ] 7.6 Register OAuth routes
    - Update `packages/backend/app/main.py` to include OAuth router
    - _Requirements: 3.1_

- [ ] 8. Implement MCP server management UI
  - [ ] 8.1 Create MCP API proxy routes
    - Create `packages/backend/app/api/mcp.py`
    - Implement GET `/api/mcp/servers/list` endpoint
    - Implement POST `/api/mcp/servers/call-tool` endpoint
    - Add IPC communication with Electron MCP manager
    - _Requirements: 4.1, 4.4_

  - [ ] 8.2 Enhance Electron MCP Manager
    - Update `packages/electron/mcp/MCPManager.js`
    - Add listServers method
    - Add testConnection method
    - Add getServerTools method
    - _Requirements: 4.1, 4.3_

  - [ ] 8.3 Create MCP server card component
    - Create `packages/frontend/components/connectors/MCPServerCard.tsx`
    - Display server name, status, and available tools
    - Add toggle, test, and remove actions
    - _Requirements: 4.1, 4.2, 4.4_

  - [ ] 8.4 Update ServiceConnectors component
    - Update `packages/frontend/components/connectors/ServiceConnectors.tsx`
    - Fetch and display MCP servers
    - Implement server management actions
    - Add error handling for connection failures
    - _Requirements: 4.1, 4.2, 4.4, 4.5_

  - [ ] 8.5 Register MCP routes
    - Update `packages/backend/app/main.py` to include MCP router
    - _Requirements: 4.1_

- [ ] 9. Implement voice input support
  - [ ] 9.1 Create Electron voice recorder
    - Create `packages/electron/voice/VoiceRecorder.js`
    - Implement audio capture using system APIs
    - Add startRecording and stopRecording methods
    - Implement transcription using Whisper API
    - _Requirements: 8.1, 8.2, 8.3_

  - [ ] 9.2 Add IPC handlers for voice recording
    - Update `packages/electron/main.js`
    - Add IPC handlers for voice recording start/stop
    - Add IPC handler for transcription
    - _Requirements: 8.1, 8.2_

  - [ ] 9.3 Create voice input button component
    - Create `packages/frontend/components/chat/VoiceInputButton.tsx`
    - Implement recording UI with visual feedback
    - Handle transcription result
    - Disable when no API key available
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

  - [ ] 9.4 Integrate voice button into chat
    - Update `packages/frontend/app/chat/page.tsx`
    - Add voice input button to chat input area
    - Populate input field with transcribed text
    - _Requirements: 8.3_

- [ ] 10. Implement data export functionality
  - [ ] 10.1 Create export service
    - Create `packages/backend/app/services/export.py`
    - Implement export_user_data function
    - Support filtering by date range
    - Include chat history and tasks
    - _Requirements: 9.1, 9.2, 9.3, 9.4_

  - [ ] 10.2 Create export API route
    - Update `packages/backend/app/api/settings.py`
    - Implement POST `/api/settings/export` endpoint
    - Return JSON file with user data
    - Add progress tracking for large exports
    - _Requirements: 9.1, 9.5_

  - [ ] 10.3 Create export dialog component
    - Create `packages/frontend/components/settings/ExportDialog.tsx`
    - Add checkboxes for data types to export
    - Add date range picker
    - Implement download functionality
    - Show progress indicator
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

  - [ ] 10.4 Integrate export into settings page
    - Update `packages/frontend/app/settings/page.tsx`
    - Add "Export Data" button in Security tab
    - Open export dialog on click
    - _Requirements: 9.1_

- [ ] 11. Add comprehensive error handling
  - [ ] 11.1 Implement backend error responses
    - Create `packages/backend/app/utils/errors.py`
    - Define standard error response format
    - Add error handlers for common exceptions
    - _Requirements: 6.1, 6.3, 6.5_

  - [ ] 11.2 Update all API routes with error handling
    - Add try-catch blocks to all route handlers
    - Return consistent error responses
    - Log errors appropriately
    - _Requirements: 6.1, 6.3, 6.5_

  - [ ] 11.3 Implement frontend error boundary
    - Create `packages/frontend/components/ErrorBoundary.tsx`
    - Catch and display React errors gracefully
    - _Requirements: 6.1_

  - [ ] 11.4 Add validation to all forms
    - Update TaskDialog with validation
    - Update API key forms with validation
    - Update settings forms with validation
    - Show inline error messages
    - _Requirements: 6.2_

  - [ ] 11.5 Add retry logic for network errors
    - Update API client to retry failed requests
    - Show retry button in error toasts
    - _Requirements: 6.3_

- [ ] 12. Performance optimizations
  - [ ] 12.1 Add database indexes
    - Create migration script to add indexes
    - Add indexes on frequently queried columns
    - _Requirements: 10.5_

  - [ ] 12.2 Implement pagination for chat history
    - Update chat API to support pagination
    - Update frontend to load messages in batches
    - _Requirements: 10.2, 10.5_

  - [ ] 12.3 Add virtual scrolling for task list
    - Install react-window or similar library
    - Update TaskManager to use virtual scrolling
    - _Requirements: 10.2_

  - [ ] 12.4 Implement debouncing for user inputs
    - Add debounce to search/filter inputs
    - Add debounce to typing indicators
    - _Requirements: 10.4_

  - [ ] 12.5 Add code splitting and lazy loading
    - Lazy load heavy components (chat, tasks)
    - Implement route-based code splitting
    - _Requirements: 10.1, 10.3_

- [ ] 13. Final integration and testing
  - [ ] 13.1 Test complete onboarding flow
    - Verify first-time user experience
    - Test skip functionality
    - Verify onboarding doesn't show again
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

  - [ ] 13.2 Test task management end-to-end
    - Create tasks manually and from chat
    - Update task status
    - Edit and delete tasks
    - Verify database persistence
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

  - [ ] 13.3 Test chat with all error scenarios
    - Test with missing API key
    - Test with invalid API key
    - Test with network errors
    - Verify error messages are helpful
    - _Requirements: 2.2, 6.1, 6.4_

  - [ ] 13.4 Test settings persistence
    - Change theme and verify it persists
    - Update notifications and verify they persist
    - Test export functionality
    - _Requirements: 7.1, 7.2, 7.3, 9.1_

  - [ ] 13.5 Test Google OAuth flow
    - Test authorization for each service
    - Verify token storage
    - Test token refresh
    - Test disconnect functionality
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

  - [ ] 13.6 Test MCP server management
    - Add and configure MCP server
    - Test connection
    - Verify tools are available
    - Test disabling server
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [ ] 13.7 Test voice input
    - Test recording start/stop
    - Verify transcription works
    - Test with missing API key
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

  - [ ] 13.8 Performance testing
    - Test with large chat history
    - Test with many tasks
    - Verify pagination works
    - Check load times
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_
