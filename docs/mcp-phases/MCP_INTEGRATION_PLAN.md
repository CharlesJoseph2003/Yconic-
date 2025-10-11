# MCP Integration Plan 🔌

## Overview

Julie will integrate with Model Context Protocol (MCP) servers, allowing users to connect to public MCP servers with one-click connections. This enables AI assistants to access external tools, data sources, and services through a standardized protocol.

## What is MCP?

Model Context Protocol (MCP) is an open protocol that standardizes how AI applications connect to external data sources and tools. It enables:
- **Filesystem Access** - Read/write local files
- **API Integration** - Connect to GitHub, Google Drive, Slack, etc.
- **Tool Execution** - Run commands and scripts
- **Resource Access** - Access databases, documents, etc.

## Implementation Phases

### Phase 1: Core Infrastructure ⚙️
**Goal:** Set up MCP SDK and basic connection system

**Tasks:**
1. Install `@modelcontextprotocol/sdk` package
2. Create `MCPManager` class in Electron
3. Set up stdio transport for local servers
4. Create IPC handlers for MCP operations
5. Build configuration file system (`.kiro/settings/mcp.json`)

**Deliverables:**
- Working MCP client in Electron
- IPC communication layer
- Configuration management

### Phase 2: Public Server Catalog 📚
**Goal:** Create curated list of public MCP servers

**Servers to Include:**
- **Filesystem** - Local file access
- **GitHub** - Repository management
- **Google Drive** - Cloud file access
- **Slack** - Team communication
- **GitLab** - Project management
- **PostgreSQL** - Database access
- **Brave Search** - Web search
- **Puppeteer** - Browser automation

**Deliverables:**
- MCP server catalog with metadata
- Server discovery system
- Category grouping

### Phase 3: Connection UI 🎨
**Goal:** Build user interface for MCP connections

**Features:**
- One-click connect buttons
- Animated loading states
- Connection status indicators
- Configuration dialogs
- Error messages with recovery

**Deliverables:**
- Enhanced ServiceConnectors component
- Configuration dialog
- Status indicators

### Phase 4: Security & Permissions 🔒
**Goal:** Implement security measures

**Features:**
- Credential encryption (OS keychain)
- Permission dialogs
- File access restrictions
- HTTPS/WSS only for remote servers
- Token management

**Deliverables:**
- Secure credential storage
- Permission system
- Access control

### Phase 5: Health & Monitoring 💚
**Goal:** Monitor server health and auto-reconnect

**Features:**
- Health checks every 60 seconds
- Auto-reconnect (max 3 attempts)
- Status indicators
- Connection diagnostics

**Deliverables:**
- Health monitoring system
- Auto-reconnect logic
- Status display

### Phase 6: Tools & Resources 🛠️
**Goal:** Display and use MCP tools

**Features:**
- List available tools
- Show tool descriptions
- Display parameters
- Execute tools from UI

**Deliverables:**
- Tools viewer component
- Tool invocation UI
- Results display

### Phase 7: Custom Servers ➕
**Goal:** Allow custom MCP server addition

**Features:**
- "Add Custom MCP" dialog
- Connection validation
- Custom server management
- Edit/delete functionality

**Deliverables:**
- Custom server dialog
- Validation system
- Server management UI

## Public MCP Servers

### Productivity
```typescript
{
  id: 'filesystem',
  name: 'Filesystem',
  description: 'Access local files and directories',
  package: '@modelcontextprotocol/server-filesystem',
  command: 'npx',
  args: ['-y', '@modelcontextprotocol/server-filesystem', '/path/to/dir'],
  category: 'Productivity',
  requiresSetup: true
}
```

### Development
```typescript
{
  id: 'github',
  name: 'GitHub',
  description: 'Manage GitHub repositories',
  package: '@modelcontextprotocol/server-github',
  command: 'npx',
  args: ['-y', '@modelcontextprotocol/server-github'],
  category: 'Development',
  requiresAuth: true,
  env: { GITHUB_TOKEN: 'required' }
}
```

### Communication
```typescript
{
  id: 'slack',
  name: 'Slack',
  description: 'Send messages and manage channels',
  package: '@modelcontextprotocol/server-slack',
  command: 'npx',
  args: ['-y', '@modelcontextprotocol/server-slack'],
  category: 'Communication',
  requiresAuth: true,
  env: { SLACK_BOT_TOKEN: 'required' }
}
```

## Technical Architecture

### Electron Main Process
```
MCPManager
├── Server Registry (catalog of available servers)
├── Connection Handler (spawn processes, manage clients)
├── Health Monitor (check status, auto-reconnect)
└── Configuration Manager (read/write mcp.json)
```

### IPC Handlers
```
mcp-connect       → Connect to MCP server
mcp-disconnect    → Disconnect from server
mcp-list-servers  → Get available servers
mcp-get-tools     → Get server tools
mcp-call-tool     → Execute MCP tool
mcp-get-status    → Get connection status
```

### Frontend Components
```
ServiceConnectors
├── MCP Server List (display available servers)
├── Connect Button (animated, async)
├── Status Indicator (connecting/connected/error)
└── Configuration Dialog (setup, auth)

MCPToolsViewer
├── Tools List (available tools)
├── Tool Details (parameters, schema)
└── Tool Executor (run tools)
```

## Configuration File

### `.kiro/settings/mcp.json`
```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/Users/username/Documents"],
      "disabled": false,
      "autoApprove": ["read_file", "list_directory"]
    },
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": {
        "GITHUB_TOKEN": "encrypted:abc123..."
      },
      "disabled": false,
      "autoApprove": []
    }
  }
}
```

## User Experience Flow

### Connecting to MCP Server

1. **User opens Connectors page**
   - Sees list of available MCP servers
   - Servers grouped by category
   - Each shows name, description, icon

2. **User clicks "Connect" on Filesystem**
   - Configuration dialog appears
   - User selects directory to grant access
   - Clicks "Connect"

3. **Connection process**
   - Button shows spinner + "Connecting..."
   - Icon pulses
   - Status badge shows "Connecting..."

4. **Connection succeeds**
   - Success toast: "Connected to Filesystem!"
   - Button changes to "Disconnect"
   - Card gets violet highlight
   - Status badge shows "Connected"

5. **Using MCP tools**
   - Julie can now read/write files
   - Tools available in chat
   - User can view available tools

### Error Handling

**Connection Failed:**
```
❌ Connection Failed
Failed to connect to GitHub MCP server.

Possible causes:
- Invalid GitHub token
- Network connectivity issues
- Server not responding

[Retry] [Configure]
```

**Permission Denied:**
```
⚠️ Permission Required
Filesystem MCP needs access to:
/Users/username/Documents

[Allow] [Deny]
```

## Security Measures

### 1. Credential Encryption
```typescript
// Encrypt before storing
const encrypted = safeStorage.encryptString(token)
config.env.GITHUB_TOKEN = `encrypted:${encrypted.toString('base64')}`

// Decrypt when needed
const decrypted = safeStorage.decryptString(Buffer.from(encrypted, 'base64'))
```

### 2. Permission System
```typescript
// Request permission
const result = await dialog.showMessageBox({
  message: `Allow Filesystem MCP to access ${path}?`,
  buttons: ['Allow', 'Deny']
})

if (result.response === 0) {
  grantedPaths.add(path)
}
```

### 3. Sandboxing
```typescript
// Validate file access
function validatePath(path: string): boolean {
  return grantedPaths.some(allowed => path.startsWith(allowed))
}
```

## Performance Optimizations

### 1. Parallel Connections
```typescript
// Connect to multiple servers at once
await Promise.all(
  serverIds.map(id => mcpManager.connect(id))
)
```

### 2. Background Startup
```typescript
// Connect on app start without blocking UI
app.on('ready', async () => {
  // Show window immediately
  createWindow()
  
  // Connect to MCP servers in background
  mcpManager.connectAll().catch(console.error)
})
```

### 3. Connection Pooling
```typescript
// Reuse existing connections
const pool = new Map<string, MCPClient>()

function getConnection(serverId: string): MCPClient {
  return pool.get(serverId) || createConnection(serverId)
}
```

## Next Steps

### Immediate (Phase 1)
1. Install MCP SDK: `npm install @modelcontextprotocol/sdk`
2. Create `packages/electron/mcp/MCPManager.js`
3. Add IPC handlers in `packages/electron/main.js`
4. Create configuration file structure

### Short-term (Phases 2-3)
1. Build MCP server catalog
2. Update ServiceConnectors UI
3. Add configuration dialogs
4. Implement connection flow

### Medium-term (Phases 4-5)
1. Add security measures
2. Implement health monitoring
3. Add auto-reconnect
4. Build tools viewer

### Long-term (Phases 6-7)
1. Add custom server support
2. Implement tool execution UI
3. Add server updates
4. Optimize performance

## Success Criteria

- ✅ Users can connect to public MCP servers with one click
- ✅ Connections persist across app restarts
- ✅ Animated loading states provide clear feedback
- ✅ Credentials are encrypted and secure
- ✅ Health monitoring detects and recovers from failures
- ✅ Custom MCP servers can be added
- ✅ MCP tools are accessible from chat
- ✅ Error messages are clear and actionable

## Resources

- **MCP Documentation:** https://modelcontextprotocol.io
- **MCP SDK:** https://github.com/modelcontextprotocol/typescript-sdk
- **Public Servers:** https://github.com/modelcontextprotocol/servers
- **shadcn MCP Docs:** https://ui.shadcn.com/docs/mcp

---

**Ready to bring MCP integration to Julie! 🚀**
