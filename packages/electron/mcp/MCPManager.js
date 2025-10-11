const { Client } = require('@modelcontextprotocol/sdk/client/index.js')
const { StdioClientTransport } = require('@modelcontextprotocol/sdk/client/stdio.js')
const { spawn } = require('child_process')
const fs = require('fs').promises
const path = require('path')
const { app, safeStorage } = require('electron')
const { MCPError, MCPErrorType } = require('./MCPError')
const {
  MCP_SERVER_CATALOG,
  getServerById,
  getAllServerIds,
  getServersByCategory: getCatalogByCategory,
  getAllCategories
} = require('./serverCatalog')

/**
 * MCPManager - Manages MCP server connections
 */
class MCPManager {
  constructor() {
    this.clients = new Map() // serverId -> MCPClient
    this.processes = new Map() // serverId -> ChildProcess
    this.serverStatus = new Map() // serverId -> status
    this.configPath = path.join(app.getPath('userData'), '.kiro', 'settings', 'mcp.json')
    this.healthCheckIntervals = new Map() // serverId -> interval
    this.catalog = MCP_SERVER_CATALOG
    this.lastError = null // Last error that occurred
    this.retryAttempts = new Map() // serverId -> retry count
  }

  /**
   * Initialize MCP Manager
   */
  async initialize() {
    console.log('[MCP] Initializing MCP Manager...')

    // Ensure config directory exists
    const configDir = path.dirname(this.configPath)
    await fs.mkdir(configDir, { recursive: true })

    // Load configuration
    await this.loadConfiguration()

    // Load custom servers from config
    await this.loadCustomServers()

    console.log('[MCP] MCP Manager initialized')
  }

  /**
   * Load MCP configuration from file
   */
  async loadConfiguration() {
    try {
      const configData = await fs.readFile(this.configPath, 'utf-8')
      this.config = JSON.parse(configData)
      console.log('[MCP] Configuration loaded:', Object.keys(this.config.mcpServers || {}).length, 'servers')
    } catch (error) {
      if (error.code === 'ENOENT') {
        // Create default configuration
        this.config = { mcpServers: {} }
        await this.saveConfiguration()
        console.log('[MCP] Created default configuration')
      } else {
        console.error('[MCP] Failed to load configuration:', error)
        this.config = { mcpServers: {} }
      }
    }
  }

  /**
   * Save MCP configuration to file
   */
  async saveConfiguration() {
    try {
      // Encrypt sensitive data before saving
      const configToSave = { ...this.config }

      if (configToSave.mcpServers) {
        configToSave.mcpServers = {}
        for (const [serverId, serverConfig] of Object.entries(this.config.mcpServers)) {
          configToSave.mcpServers[serverId] = {
            ...serverConfig,
            env: this.encryptEnvVars(serverConfig.env || {})
          }
        }
      }

      await fs.writeFile(
        this.configPath,
        JSON.stringify(configToSave, null, 2),
        'utf-8'
      )
      console.log('[MCP] Configuration saved')
    } catch (error) {
      console.error('[MCP] Failed to save configuration:', error)
      throw error
    }
  }

  /**
   * Encrypt environment variables containing sensitive data
   */
  encryptEnvVars(env) {
    if (!safeStorage.isEncryptionAvailable()) {
      console.warn('[MCP] Encryption not available, storing env vars in plain text')
      return env
    }

    const encryptedEnv = {}
    const sensitiveKeys = ['API_KEY', 'TOKEN', 'SECRET', 'PASSWORD', 'CREDENTIALS']

    for (const [key, value] of Object.entries(env)) {
      // Check if key contains sensitive data
      const isSensitive = sensitiveKeys.some(sensitiveKey =>
        key.toUpperCase().includes(sensitiveKey)
      )

      if (isSensitive && typeof value === 'string') {
        try {
          const encrypted = safeStorage.encryptString(value)
          encryptedEnv[key] = {
            encrypted: true,
            value: encrypted.toString('base64')
          }
        } catch (error) {
          console.error(`[MCP] Failed to encrypt ${key}:`, error)
          encryptedEnv[key] = value
        }
      } else {
        encryptedEnv[key] = value
      }
    }

    return encryptedEnv
  }

  /**
   * Decrypt environment variables
   */
  decryptEnvVars(env) {
    if (!safeStorage.isEncryptionAvailable()) {
      return env
    }

    const decryptedEnv = {}

    for (const [key, value] of Object.entries(env)) {
      if (typeof value === 'object' && value.encrypted) {
        try {
          const buffer = Buffer.from(value.value, 'base64')
          const decrypted = safeStorage.decryptString(buffer)
          decryptedEnv[key] = decrypted
        } catch (error) {
          console.error(`[MCP] Failed to decrypt ${key}:`, error)
          decryptedEnv[key] = value.value
        }
      } else {
        decryptedEnv[key] = value
      }
    }

    return decryptedEnv
  }

  /**
   * Connect to an MCP server
   */
  async connect(serverId, serverConfig) {
    console.log(`[MCP] Connecting to ${serverId}...`)

    // Check if already connected
    if (this.clients.has(serverId)) {
      throw new MCPError(
        MCPErrorType.ALREADY_CONNECTED,
        `Server ${serverId} is already connected`,
        { serverId }
      )
    }

    // Validate server config
    if (!serverConfig || !serverConfig.command) {
      throw new MCPError(
        MCPErrorType.INVALID_CONFIG,
        `Invalid configuration for ${serverId}`,
        { serverId }
      )
    }

    try {
      // Update status
      this.serverStatus.set(serverId, 'connecting')

      // Set connection timeout
      const connectionTimeout = setTimeout(() => {
        this.cleanup(serverId)
        this.serverStatus.set(serverId, 'error')
        throw MCPError.connectionTimeout(serverId, 30000)
      }, 30000)

      // Decrypt environment variables
      const decryptedEnv = this.decryptEnvVars(serverConfig.env || {})

      // Spawn MCP server process
      let serverProcess
      try {
        serverProcess = spawn(serverConfig.command, serverConfig.args, {
          env: {
            ...process.env,
            ...decryptedEnv
          },
          stdio: ['pipe', 'pipe', 'pipe']
        })
      } catch (spawnError) {
        clearTimeout(connectionTimeout)
        throw MCPError.processSpawnFailed(
          serverId,
          `${serverConfig.command} ${serverConfig.args.join(' ')}`,
          spawnError
        )
      }

      // Handle process errors
      serverProcess.on('error', (error) => {
        console.error(`[MCP] Server ${serverId} process error:`, error)
        clearTimeout(connectionTimeout)
        this.serverStatus.set(serverId, 'error')
        const mcpError = MCPError.fromError(error, serverId)
        this.lastError = mcpError
      })

      serverProcess.on('exit', (code) => {
        console.log(`[MCP] Server ${serverId} process exited with code ${code}`)
        clearTimeout(connectionTimeout)
        if (code !== 0 && code !== null) {
          const error = new MCPError(
            MCPErrorType.PROCESS_CRASHED,
            `Server ${serverId} process exited with code ${code}`,
            { serverId, exitCode: code }
          )
          this.lastError = error
        }
        this.handleDisconnect(serverId)
      })

      // Log stderr for debugging
      serverProcess.stderr.on('data', (data) => {
        console.error(`[MCP] ${serverId} stderr:`, data.toString())
      })

      // Store process
      this.processes.set(serverId, serverProcess)

      // Create stdio transport
      const transport = new StdioClientTransport({
        command: serverConfig.command,
        args: serverConfig.args,
        env: {
          ...process.env,
          ...decryptedEnv
        }
      })

      // Create MCP client
      const client = new Client(
        {
          name: 'julie-ai',
          version: '1.0.0'
        },
        {
          capabilities: {
            roots: {
              listChanged: true
            },
            sampling: {}
          }
        }
      )

      // Connect client
      try {
        await client.connect(transport)
      } catch (connectError) {
        clearTimeout(connectionTimeout)
        throw MCPError.connectionFailed(
          serverId,
          connectError.message || 'Failed to establish connection',
          connectError
        )
      }

      // Clear timeout on success
      clearTimeout(connectionTimeout)

      // Store client
      this.clients.set(serverId, client)

      // Update status
      this.serverStatus.set(serverId, 'connected')

      // Save to configuration
      this.config.mcpServers[serverId] = {
        ...serverConfig,
        disabled: false
      }
      await this.saveConfiguration()

      // Start health monitoring
      this.startHealthCheck(serverId)

      console.log(`[MCP] Successfully connected to ${serverId}`)

      return {
        success: true,
        serverId,
        status: 'connected'
      }
    } catch (error) {
      console.error(`[MCP] Failed to connect to ${serverId}:`, error)

      // Cleanup on failure
      this.cleanup(serverId)
      this.serverStatus.set(serverId, 'error')

      // Convert to MCPError if not already
      const mcpError = error instanceof MCPError
        ? error
        : MCPError.fromError(error, serverId)

      this.lastError = mcpError
      throw mcpError
    }
  }

  /**
   * Disconnect from an MCP server
   */
  async disconnect(serverId) {
    console.log(`[MCP] Disconnecting from ${serverId}...`)

    try {
      // Stop health check
      this.stopHealthCheck(serverId)

      // Close client
      const client = this.clients.get(serverId)
      if (client) {
        await client.close()
        this.clients.delete(serverId)
      }

      // Kill process
      const process = this.processes.get(serverId)
      if (process) {
        process.kill()
        this.processes.delete(serverId)
      }

      // Update status
      this.serverStatus.set(serverId, 'disconnected')

      // Update configuration
      if (this.config.mcpServers[serverId]) {
        this.config.mcpServers[serverId].disabled = true
        await this.saveConfiguration()
      }

      console.log(`[MCP] Disconnected from ${serverId}`)

      return {
        success: true,
        serverId,
        status: 'disconnected'
      }
    } catch (error) {
      console.error(`[MCP] Failed to disconnect from ${serverId}:`, error)
      throw error
    }
  }

  /**
   * Get list of available tools from a server
   */
  async getTools(serverId) {
    const client = this.clients.get(serverId)

    if (!client) {
      throw new MCPError(
        MCPErrorType.NOT_CONNECTED,
        `Server ${serverId} is not connected`,
        { serverId }
      )
    }

    try {
      const response = await client.listTools()
      return response.tools || []
    } catch (error) {
      console.error(`[MCP] Failed to get tools from ${serverId}:`, error)
      const mcpError = MCPError.fromError(error, serverId)
      throw mcpError
    }
  }

  /**
   * Call a tool on an MCP server
   */
  async callTool(serverId, toolName, args) {
    const client = this.clients.get(serverId)

    if (!client) {
      throw new MCPError(
        MCPErrorType.NOT_CONNECTED,
        `Server ${serverId} is not connected`,
        { serverId }
      )
    }

    try {
      const response = await client.callTool({
        name: toolName,
        arguments: args
      })
      return response
    } catch (error) {
      console.error(`[MCP] Failed to call tool ${toolName} on ${serverId}:`, error)

      // Check if tool not found
      if (error.message && error.message.includes('not found')) {
        throw MCPError.toolNotFound(serverId, toolName)
      }

      // Tool execution failed
      throw MCPError.toolExecutionFailed(
        serverId,
        toolName,
        error.message || 'Unknown error',
        error
      )
    }
  }

  /**
   * Get server status
   */
  getStatus(serverId) {
    return this.serverStatus.get(serverId) || 'disconnected'
  }

  /**
   * Get all server statuses
   */
  getAllStatuses() {
    const statuses = {}
    for (const [serverId, status] of this.serverStatus.entries()) {
      statuses[serverId] = status
    }
    return statuses
  }

  /**
   * Start health check for a server
   */
  startHealthCheck(serverId) {
    // Check every 60 seconds
    const interval = setInterval(async () => {
      try {
        const client = this.clients.get(serverId)
        if (client) {
          // Try to list tools as a health check
          await client.listTools()
          this.serverStatus.set(serverId, 'connected')
        }
      } catch (error) {
        console.error(`[MCP] Health check failed for ${serverId}:`, error)
        this.serverStatus.set(serverId, 'unhealthy')
        // Attempt reconnect
        this.attemptReconnect(serverId)
      }
    }, 60000)

    this.healthCheckIntervals.set(serverId, interval)
  }

  /**
   * Stop health check for a server
   */
  stopHealthCheck(serverId) {
    const interval = this.healthCheckIntervals.get(serverId)
    if (interval) {
      clearInterval(interval)
      this.healthCheckIntervals.delete(serverId)
    }
  }

  /**
   * Attempt to reconnect to a server
   */
  async attemptReconnect(serverId, maxAttempts = 3) {
    console.log(`[MCP] Attempting to reconnect to ${serverId}...`)

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        // Wait before retry
        await new Promise(resolve => setTimeout(resolve, 5000 * attempt))

        // Get server config
        const serverConfig = this.config.mcpServers[serverId]
        if (!serverConfig) {
          console.error(`[MCP] No configuration found for ${serverId}`)
          return
        }

        // Cleanup old connection
        this.cleanup(serverId)

        // Try to reconnect
        await this.connect(serverId, serverConfig)

        console.log(`[MCP] Successfully reconnected to ${serverId}`)
        return
      } catch (error) {
        console.error(`[MCP] Reconnect attempt ${attempt} failed for ${serverId}:`, error)
      }
    }

    console.error(`[MCP] Failed to reconnect to ${serverId} after ${maxAttempts} attempts`)
    this.serverStatus.set(serverId, 'error')
  }

  /**
   * Handle unexpected disconnect
   */
  handleDisconnect(serverId) {
    console.log(`[MCP] Server ${serverId} disconnected unexpectedly`)

    this.cleanup(serverId)
    this.serverStatus.set(serverId, 'disconnected')

    // Attempt reconnect if it was previously connected
    if (this.config.mcpServers[serverId] && !this.config.mcpServers[serverId].disabled) {
      this.attemptReconnect(serverId)
    }
  }

  /**
   * Cleanup resources for a server
   */
  cleanup(serverId) {
    // Stop health check
    this.stopHealthCheck(serverId)

    // Remove client
    this.clients.delete(serverId)

    // Remove process
    const process = this.processes.get(serverId)
    if (process) {
      try {
        process.kill()
      } catch (error) {
        // Ignore errors
      }
      this.processes.delete(serverId)
    }
  }

  /**
   * Cleanup all resources
   */
  async cleanup() {
    console.log('[MCP] Cleaning up all MCP connections...')

    // Stop all health checks
    for (const serverId of this.healthCheckIntervals.keys()) {
      this.stopHealthCheck(serverId)
    }

    // Close all clients
    for (const [serverId, client] of this.clients.entries()) {
      try {
        await client.close()
      } catch (error) {
        console.error(`[MCP] Error closing client ${serverId}:`, error)
      }
    }

    // Kill all processes
    for (const [serverId, process] of this.processes.entries()) {
      try {
        process.kill()
      } catch (error) {
        console.error(`[MCP] Error killing process ${serverId}:`, error)
      }
    }

    // Clear maps
    this.clients.clear()
    this.processes.clear()
    this.serverStatus.clear()
    this.healthCheckIntervals.clear()

    console.log('[MCP] Cleanup complete')
  }

  /**
   * Get all available servers from catalog
   */
  getAvailableServers() {
    return Object.values(this.catalog).map(server => ({
      ...server,
      status: this.getStatus(server.id)
    }))
  }

  /**
   * Get servers grouped by category
   */
  getServersByCategory() {
    const grouped = {}

    for (const server of Object.values(this.catalog)) {
      const category = server.category
      if (!grouped[category]) {
        grouped[category] = []
      }
      grouped[category].push({
        ...server,
        status: this.getStatus(server.id)
      })
    }

    return grouped
  }

  /**
   * Get server info by ID
   */
  getServerInfo(serverId) {
    const server = getServerById(serverId)
    if (!server) {
      return null
    }

    return {
      ...server,
      status: this.getStatus(serverId)
    }
  }

  /**
   * Search servers
   */
  searchServers(query) {
    const lowerQuery = query.toLowerCase()
    return Object.values(this.catalog)
      .filter(server =>
        server.name.toLowerCase().includes(lowerQuery) ||
        server.description.toLowerCase().includes(lowerQuery) ||
        server.category.toLowerCase().includes(lowerQuery)
      )
      .map(server => ({
        ...server,
        status: this.getStatus(server.id)
      }))
  }

  /**
   * Get last error for a server
   */
  getLastError(serverId) {
    if (this.lastError && this.lastError.details.serverId === serverId) {
      return this.lastError.toJSON()
    }
    return null
  }

  /**
   * Retry connection with exponential backoff
   */
  async retryConnection(serverId, maxAttempts = 3) {
    const currentAttempts = this.retryAttempts.get(serverId) || 0

    if (currentAttempts >= maxAttempts) {
      throw new MCPError(
        MCPErrorType.CONNECTION_FAILED,
        `Failed to connect to ${serverId} after ${maxAttempts} attempts`,
        { serverId, attempts: currentAttempts }
      )
    }

    // Increment retry count
    this.retryAttempts.set(serverId, currentAttempts + 1)

    // Calculate delay with exponential backoff
    const delay = Math.min(1000 * Math.pow(2, currentAttempts), 30000)

    console.log(`[MCP] Retrying connection to ${serverId} (attempt ${currentAttempts + 1}/${maxAttempts}) after ${delay}ms`)

    // Wait before retry
    await new Promise(resolve => setTimeout(resolve, delay))

    // Get server config
    const serverConfig = this.config.mcpServers[serverId]
    if (!serverConfig) {
      throw MCPError.serverNotFound(serverId)
    }

    try {
      // Attempt connection
      const result = await this.connect(serverId, serverConfig)

      // Reset retry count on success
      this.retryAttempts.delete(serverId)

      return result
    } catch (error) {
      // If error is retryable and we haven't hit max attempts, retry again
      if (error.isRetryable && error.isRetryable() && currentAttempts + 1 < maxAttempts) {
        return this.retryConnection(serverId, maxAttempts)
      }

      throw error
    }
  }

  /**
   * Clear retry attempts for a server
   */
  clearRetryAttempts(serverId) {
    this.retryAttempts.delete(serverId)
  }

  /**
   * Get retry attempts for a server
   */
  getRetryAttempts(serverId) {
    return this.retryAttempts.get(serverId) || 0
  }

  /**
   * Add a custom MCP server to the catalog
   */
  async addCustomServer(serverConfig) {
    console.log(`[MCP] Adding custom server: ${serverConfig.id}`)
    
    // Validate server config
    if (!serverConfig.id || !serverConfig.name || !serverConfig.command) {
      throw new MCPError(
        MCPErrorType.INVALID_CONFIG,
        'Invalid server configuration: id, name, and command are required',
        { serverConfig }
      )
    }

    // Check if server already exists
    if (this.catalog[serverConfig.id]) {
      throw new MCPError(
        MCPErrorType.INVALID_CONFIG,
        `Server ${serverConfig.id} already exists in catalog`,
        { serverId: serverConfig.id }
      )
    }

    try {
      // Add to catalog
      this.catalog[serverConfig.id] = {
        id: serverConfig.id,
        name: serverConfig.name,
        displayName: serverConfig.displayName || serverConfig.name,
        description: serverConfig.description || 'Custom MCP server',
        icon: 'Cloud',
        category: serverConfig.category || 'Custom',
        type: 'custom',
        package: serverConfig.command,
        command: serverConfig.command,
        args: serverConfig.args || [],
        env: serverConfig.env || {},
        tools: [],
        status: 'disconnected',
        isCustom: true
      }

      // Save to configuration
      if (!this.config.customServers) {
        this.config.customServers = {}
      }
      
      this.config.customServers[serverConfig.id] = {
        id: serverConfig.id,
        name: serverConfig.name,
        displayName: serverConfig.displayName || serverConfig.name,
        description: serverConfig.description || 'Custom MCP server',
        category: serverConfig.category || 'Custom',
        command: serverConfig.command,
        args: serverConfig.args || [],
        env: serverConfig.env || {}
      }

      await this.saveConfiguration()

      console.log(`[MCP] Custom server ${serverConfig.id} added successfully`)

      return {
        success: true,
        server: this.catalog[serverConfig.id]
      }
    } catch (error) {
      console.error(`[MCP] Failed to add custom server:`, error)
      throw MCPError.fromError(error, serverConfig.id)
    }
  }

  /**
   * Remove a custom MCP server from the catalog
   */
  async removeCustomServer(serverId) {
    console.log(`[MCP] Removing custom server: ${serverId}`)

    // Check if server exists and is custom
    const server = this.catalog[serverId]
    if (!server) {
      throw MCPError.serverNotFound(serverId)
    }

    if (!server.isCustom) {
      throw new MCPError(
        MCPErrorType.INVALID_CONFIG,
        `Server ${serverId} is not a custom server and cannot be removed`,
        { serverId }
      )
    }

    try {
      // Disconnect if connected
      if (this.clients.has(serverId)) {
        await this.disconnect(serverId)
      }

      // Remove from catalog
      delete this.catalog[serverId]

      // Remove from configuration
      if (this.config.customServers) {
        delete this.config.customServers[serverId]
      }

      // Remove from mcpServers config
      if (this.config.mcpServers) {
        delete this.config.mcpServers[serverId]
      }

      await this.saveConfiguration()

      console.log(`[MCP] Custom server ${serverId} removed successfully`)

      return {
        success: true,
        serverId
      }
    } catch (error) {
      console.error(`[MCP] Failed to remove custom server:`, error)
      throw MCPError.fromError(error, serverId)
    }
  }

  /**
   * Update a custom MCP server configuration
   */
  async updateCustomServer(serverId, updates) {
    console.log(`[MCP] Updating custom server: ${serverId}`)

    // Check if server exists and is custom
    const server = this.catalog[serverId]
    if (!server) {
      throw MCPError.serverNotFound(serverId)
    }

    if (!server.isCustom) {
      throw new MCPError(
        MCPErrorType.INVALID_CONFIG,
        `Server ${serverId} is not a custom server and cannot be updated`,
        { serverId }
      )
    }

    try {
      // Disconnect if connected (will need to reconnect with new config)
      const wasConnected = this.clients.has(serverId)
      if (wasConnected) {
        await this.disconnect(serverId)
      }

      // Update catalog
      this.catalog[serverId] = {
        ...this.catalog[serverId],
        ...updates,
        id: serverId, // Prevent ID change
        isCustom: true // Preserve custom flag
      }

      // Update configuration
      if (this.config.customServers && this.config.customServers[serverId]) {
        this.config.customServers[serverId] = {
          ...this.config.customServers[serverId],
          ...updates,
          id: serverId
        }
      }

      await this.saveConfiguration()

      console.log(`[MCP] Custom server ${serverId} updated successfully`)

      return {
        success: true,
        server: this.catalog[serverId],
        wasConnected
      }
    } catch (error) {
      console.error(`[MCP] Failed to update custom server:`, error)
      throw MCPError.fromError(error, serverId)
    }
  }

  /**
   * Load custom servers from configuration
   */
  async loadCustomServers() {
    if (!this.config.customServers) {
      return
    }

    console.log(`[MCP] Loading ${Object.keys(this.config.customServers).length} custom servers`)

    for (const [serverId, serverConfig] of Object.entries(this.config.customServers)) {
      this.catalog[serverId] = {
        id: serverId,
        name: serverConfig.name,
        displayName: serverConfig.displayName || serverConfig.name,
        description: serverConfig.description || 'Custom MCP server',
        icon: 'Cloud',
        category: serverConfig.category || 'Custom',
        type: 'custom',
        package: serverConfig.command,
        command: serverConfig.command,
        args: serverConfig.args || [],
        env: serverConfig.env || {},
        tools: [],
        status: this.getStatus(serverId),
        isCustom: true
      }
    }

    console.log(`[MCP] Custom servers loaded`)
  }
}

module.exports = MCPManager
