# Design Document: MCP Server Integration

## Overview

This design outlines the integration of Model Context Protocol (MCP) servers into Julie, enabling users to connect to public and custom MCP servers with one-click connections. The implementation follows MCP specification and provides a seamless user experience.

## Architecture

### System Components

```
Frontend (React/Next.js)
├── ServiceConnectors Component
│   ├── MCP Server List
│   ├── Connection UI
│   └── Status Display
├── MCP Configuration Dialog
└── MCP Tools Viewer

Electron Main Process
├── MCP Manager
│   ├── Server Registry
│   ├── Connection Handler
│   └── Health Monitor
├── IPC Handlers
│   ├── connect-mcp
│   ├── disconnect-mcp
│   ├── list-mcp-servers
│   └── get-mcp-tools
└── Configuration Manager

MCP Servers (External)
├── Public MCP Servers
│   ├── Filesystem MCP
│   ├── GitHub MCP
│   ├── Google Drive MCP
│   └── Slack MCP
└── Custom MCP Servers
```

## Data Models

### MCP Server Definition

```typescript
interface MCPServer {
  id: string
  name: string
  description: string
  icon: string
  category: 'Productivity' | 'AI' | 'Payments' | 'Development' | 'Custom'
  type: 'stdio' | 'sse' | 'websocket'
  connection: {
    command?: string
    args?: string[]
    url?: string
    env?: Record<string, string>
  }
  auth?: {
    type: 'none' | 'api-key' | 'oauth'
    required: boolean
  }
  status: 'disconnected' | 'connecting' | 'connected' | 'error'
  tools?: MCPTool[]
  resources?: MCPResource[]
}

interface MCPTool {
  name: string
  description: string
  inputSchema: JSONSchema
}

interface MCPResource {
  uri: string
  name: string
  description?: string
  mimeType?: string
}
```

### MCP Configuration File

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
      "disabled": false
    }
  }
}
```

## MCP Connection Flow

### 1. Server Discovery

```typescript
// Load public MCP servers from catalog
const PUBLIC_MCP_SERVERS = [
  {
    id: 'filesystem',
    name: 'Filesystem',
    description: 'Access local files and directories',
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-filesystem'],
    category: 'Productivity',
  },
  {
    id: 'github',
    name: 'GitHub',
    description: 'Interact with GitHub repositories',
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-github'],
    category: 'Development',
  },
  // ... more servers
]
```

### 2. Connection Process

```typescript
async function connectMCPServer(serverId: string): Promise<void> {
  // 1. Get server definition
  const server = PUBLIC_MCP_SERVERS.find(s => s.id === serverId)
  
  // 2. Check if already connected
  if (isConnected(serverId)) {
    throw new Error('Server already connected')
  }
  
  // 3. Start MCP server process (stdio)
  const process = spawn(server.command, server.args, {
    env: { ...process.env, ...server.env }
  })
  
  // 4. Initialize MCP client
  const transport = new StdioClientTransport({
    command: server.command,
    args: server.args
  })
  
  const client = new Client({
    name: 'julie-ai',
    version: '1.0.0'
  }, {
    capabilities: {}
  })
  
  await client.connect(transport)
  
  // 5. List available tools
  const tools = await client.listTools()
  
  // 6. Save to configuration
  await saveMCPConfig(serverId, server)
  
  // 7. Store client reference
  mcpClients.set(serverId, client)
  
  // 8. Start health monitoring
  startHealthCheck(serverId)
}
```

### 3. Tool Invocation

```typescript
async function callMCPTool(
  serverId: string,
  toolName: string,
  args: Record<string, any>
): Promise<any> {
  const client = mcpClients.get(serverId)
  
  if (!client) {
    throw new Error('Server not connected')
  }
  
  const result = await client.callTool({
    name: toolName,
    arguments: args
  })
  
  return result
}
```

## Public MCP Server Catalog

### Curated List

```typescript
const MCP_CATALOG = {
  productivity: [
    {
      id: 'filesystem',
      name: 'Filesystem',
      description: 'Read and write local files',
      package: '@modelcontextprotocol/server-filesystem',
      icon: 'Folder',
      requiresSetup: true,
      setupInstructions: 'Choose a directory to grant access'
    },
    {
      id: 'google-drive',
      name: 'Google Drive',
      description: 'Access Google Drive files',
      package: '@modelcontextprotocol/server-gdrive',
      icon: 'Cloud',
      requiresAuth: true
    }
  ],
  development: [
    {
      id: 'github',
      name: 'GitHub',
      description: 'Manage GitHub repositories',
      package: '@modelcontextprotocol/server-github',
      icon: 'Github',
      requiresAuth: true
    },
    {
      id: 'gitlab',
      name: 'GitLab',
      description: 'Manage GitLab projects',
      package: '@modelcontextprotocol/server-gitlab',
      icon: 'GitBranch',
      requiresAuth: true
    }
  ],
  communication: [
    {
      id: 'slack',
      name: 'Slack',
      description: 'Send messages and manage channels',
      package: '@modelcontextprotocol/server-slack',
      icon: 'MessageSquare',
      requiresAuth: true
    }
  ]
}
```

## IPC Communication

### Frontend → Electron

```typescript
// Connect to MCP server
const result = await window.electronAPI.mcp.connect({
  serverId: 'filesystem',
  config: {
    path: '/Users/username/Documents'
  }
})

// Disconnect from MCP server
await window.electronAPI.mcp.disconnect('filesystem')

// List available servers
const servers = await window.electronAPI.mcp.listServers()

// Get server tools
const tools = await window.electronAPI.mcp.getTools('filesystem')

// Call MCP tool
const result = await window.electronAPI.mcp.callTool({
  serverId: 'filesystem',
  toolName: 'read_file',
  args: { path: '/path/to/file.txt' }
})
```

### Electron IPC Handlers

```typescript
// packages/electron/mcp.js
ipcMain.handle('mcp-connect', async (event, { serverId, config }) => {
  try {
    await mcpManager.connect(serverId, config)
    return { success: true }
  } catch (error) {
    return { success: false, error: error.message }
  }
})

ipcMain.handle('mcp-disconnect', async (event, serverId) => {
  try {
    await mcpManager.disconnect(serverId)
    return { success: true }
  } catch (error) {
    return { success: false, error: error.message }
  }
})

ipcMain.handle('mcp-list-servers', async () => {
  return mcpManager.listServers()
})

ipcMain.handle('mcp-get-tools', async (event, serverId) => {
  return mcpManager.getTools(serverId)
})

ipcMain.handle('mcp-call-tool', async (event, { serverId, toolName, args }) => {
  return mcpManager.callTool(serverId, toolName, args)
})
```

## UI Components

### Enhanced ServiceConnectors

```typescript
// Show MCP servers from catalog
const mcpServers = await electronAPI.mcp.listServers()

// Connect button handler
const handleConnect = async (serverId: string) => {
  setConnecting(serverId)
  
  try {
    const result = await electronAPI.mcp.connect({
      serverId,
      config: {} // or show config dialog
    })
    
    if (result.success) {
      toast.success('Connected!')
      updateServerStatus(serverId, 'connected')
    }
  } catch (error) {
    toast.error('Connection failed')
  } finally {
    setConnecting(null)
  }
}
```

### MCP Configuration Dialog

```typescript
<Dialog>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Configure {server.name}</DialogTitle>
    </DialogHeader>
    
    {server.requiresSetup && (
      <div>
        <Label>Directory Path</Label>
        <Input 
          type="text" 
          placeholder="/path/to/directory"
          value={config.path}
          onChange={(e) => setConfig({ path: e.target.value })}
        />
        <Button onClick={selectDirectory}>Browse...</Button>
      </div>
    )}
    
    {server.requiresAuth && (
      <div>
        <Label>API Token</Label>
        <Input 
          type="password"
          placeholder="Enter your API token"
          value={config.token}
          onChange={(e) => setConfig({ token: e.target.value })}
        />
      </div>
    )}
    
    <DialogFooter>
      <Button onClick={handleConnect}>Connect</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
```

## Health Monitoring

```typescript
class MCPHealthMonitor {
  private intervals: Map<string, NodeJS.Timeout> = new Map()
  
  startMonitoring(serverId: string) {
    const interval = setInterval(async () => {
      try {
        const client = mcpClients.get(serverId)
        await client.ping()
        updateServerHealth(serverId, 'healthy')
      } catch (error) {
        updateServerHealth(serverId, 'unhealthy')
        this.attemptReconnect(serverId)
      }
    }, 60000) // Check every 60 seconds
    
    this.intervals.set(serverId, interval)
  }
  
  stopMonitoring(serverId: string) {
    const interval = this.intervals.get(serverId)
    if (interval) {
      clearInterval(interval)
      this.intervals.delete(serverId)
    }
  }
  
  async attemptReconnect(serverId: string, maxAttempts = 3) {
    for (let i = 0; i < maxAttempts; i++) {
      try {
        await mcpManager.reconnect(serverId)
        return
      } catch (error) {
        await new Promise(resolve => setTimeout(resolve, 5000))
      }
    }
    
    // Give up after max attempts
    updateServerStatus(serverId, 'error')
  }
}
```

## Security Considerations

### 1. Credential Storage

```typescript
// Encrypt tokens before storing
const encryptedToken = await safeStorage.encryptString(token)

// Store in mcp.json
config.env.GITHUB_TOKEN = `encrypted:${encryptedToken.toString('base64')}`

// Decrypt when needed
const decrypted = safeStorage.decryptString(
  Buffer.from(encryptedToken, 'base64')
)
```

### 2. Permission Management

```typescript
// Request permission before file access
const hasPermission = await dialog.showMessageBox({
  type: 'question',
  message: `Allow ${serverName} to access ${path}?`,
  buttons: ['Allow', 'Deny']
})

if (hasPermission.response === 0) {
  // Grant permission
  grantedPaths.add(path)
}
```

### 3. Sandboxing

```typescript
// Restrict MCP server access
const allowedPaths = [
  '/Users/username/Documents',
  '/Users/username/Downloads'
]

function validatePath(requestedPath: string): boolean {
  return allowedPaths.some(allowed => 
    requestedPath.startsWith(allowed)
  )
}
```

## Error Handling

```typescript
enum MCPErrorType {
  CONNECTION_FAILED = 'connection_failed',
  AUTH_FAILED = 'auth_failed',
  TIMEOUT = 'timeout',
  SERVER_ERROR = 'server_error',
  PERMISSION_DENIED = 'permission_denied',
  VERSION_MISMATCH = 'version_mismatch'
}

class MCPError extends Error {
  constructor(
    public type: MCPErrorType,
    message: string,
    public recovery?: string
  ) {
    super(message)
  }
}

// Usage
try {
  await connectMCPServer('github')
} catch (error) {
  if (error instanceof MCPError) {
    switch (error.type) {
      case MCPErrorType.AUTH_FAILED:
        showAuthDialog()
        break
      case MCPErrorType.TIMEOUT:
        showRetryButton()
        break
      default:
        showErrorMessage(error.message, error.recovery)
    }
  }
}
```

## Performance Optimization

### 1. Parallel Connections

```typescript
// Connect to multiple servers in parallel
await Promise.all(
  serverIds.map(id => connectMCPServer(id))
)
```

### 2. Connection Pooling

```typescript
// Reuse connections
const connectionPool = new Map<string, MCPClient>()

function getOrCreateConnection(serverId: string): MCPClient {
  if (connectionPool.has(serverId)) {
    return connectionPool.get(serverId)!
  }
  
  const client = createMCPClient(serverId)
  connectionPool.set(serverId, client)
  return client
}
```

### 3. Lazy Loading

```typescript
// Only load MCP servers when needed
const mcpServers = lazy(() => import('./mcp-catalog'))
```

## Testing Strategy

### Unit Tests
- MCP connection logic
- Configuration management
- Error handling
- Health monitoring

### Integration Tests
- End-to-end connection flow
- Tool invocation
- Multi-server management

### Manual Tests
- Connect to each public MCP server
- Test error scenarios
- Verify security measures
- Check performance
