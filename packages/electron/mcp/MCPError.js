/**
 * MCP Error Types
 */
const MCPErrorType = {
  // Connection Errors
  CONNECTION_FAILED: 'CONNECTION_FAILED',
  CONNECTION_TIMEOUT: 'CONNECTION_TIMEOUT',
  CONNECTION_REFUSED: 'CONNECTION_REFUSED',
  ALREADY_CONNECTED: 'ALREADY_CONNECTED',
  NOT_CONNECTED: 'NOT_CONNECTED',
  
  // Authentication Errors
  AUTH_FAILED: 'AUTH_FAILED',
  AUTH_REQUIRED: 'AUTH_REQUIRED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  
  // Permission Errors
  PERMISSION_DENIED: 'PERMISSION_DENIED',
  INSUFFICIENT_PERMISSIONS: 'INSUFFICIENT_PERMISSIONS',
  
  // Configuration Errors
  INVALID_CONFIG: 'INVALID_CONFIG',
  MISSING_CONFIG: 'MISSING_CONFIG',
  CONFIG_LOAD_FAILED: 'CONFIG_LOAD_FAILED',
  CONFIG_SAVE_FAILED: 'CONFIG_SAVE_FAILED',
  
  // Server Errors
  SERVER_NOT_FOUND: 'SERVER_NOT_FOUND',
  SERVER_UNAVAILABLE: 'SERVER_UNAVAILABLE',
  SERVER_ERROR: 'SERVER_ERROR',
  VERSION_MISMATCH: 'VERSION_MISMATCH',
  
  // Tool Errors
  TOOL_NOT_FOUND: 'TOOL_NOT_FOUND',
  TOOL_EXECUTION_FAILED: 'TOOL_EXECUTION_FAILED',
  INVALID_TOOL_ARGS: 'INVALID_TOOL_ARGS',
  
  // Network Errors
  NETWORK_ERROR: 'NETWORK_ERROR',
  TIMEOUT: 'TIMEOUT',
  
  // Process Errors
  PROCESS_SPAWN_FAILED: 'PROCESS_SPAWN_FAILED',
  PROCESS_CRASHED: 'PROCESS_CRASHED',
  
  // Unknown
  UNKNOWN_ERROR: 'UNKNOWN_ERROR'
}

/**
 * Recovery suggestions for each error type
 */
const RecoverySuggestions = {
  [MCPErrorType.CONNECTION_FAILED]: [
    'Check your internet connection',
    'Verify the server is running',
    'Check firewall settings',
    'Try again in a few moments'
  ],
  [MCPErrorType.CONNECTION_TIMEOUT]: [
    'Check your internet connection',
    'The server may be slow to respond',
    'Try increasing the timeout duration',
    'Try again later'
  ],
  [MCPErrorType.CONNECTION_REFUSED]: [
    'Verify the server address is correct',
    'Check if the server is running',
    'Check firewall settings',
    'Verify port is not blocked'
  ],
  [MCPErrorType.ALREADY_CONNECTED]: [
    'Disconnect first before reconnecting',
    'Refresh the connection status'
  ],
  [MCPErrorType.NOT_CONNECTED]: [
    'Connect to the server first',
    'Check connection status'
  ],
  [MCPErrorType.AUTH_FAILED]: [
    'Verify your credentials are correct',
    'Check if your token has expired',
    'Regenerate your API key',
    'Contact the service provider'
  ],
  [MCPErrorType.AUTH_REQUIRED]: [
    'Configure authentication credentials',
    'Add your API key in settings',
    'Complete the authentication flow'
  ],
  [MCPErrorType.INVALID_CREDENTIALS]: [
    'Double-check your API key',
    'Verify username and password',
    'Regenerate credentials if needed',
    'Check for typos in credentials'
  ],
  [MCPErrorType.TOKEN_EXPIRED]: [
    'Refresh your access token',
    'Re-authenticate with the service',
    'Generate a new API key'
  ],
  [MCPErrorType.PERMISSION_DENIED]: [
    'Grant required permissions',
    'Check file/folder access rights',
    'Run with appropriate privileges',
    'Contact administrator'
  ],
  [MCPErrorType.INSUFFICIENT_PERMISSIONS]: [
    'Request additional permissions',
    'Check your account access level',
    'Contact administrator for access'
  ],
  [MCPErrorType.INVALID_CONFIG]: [
    'Review configuration settings',
    'Check for required fields',
    'Verify configuration format',
    'Reset to default configuration'
  ],
  [MCPErrorType.MISSING_CONFIG]: [
    'Complete server configuration',
    'Add required settings',
    'Use configuration wizard'
  ],
  [MCPErrorType.CONFIG_LOAD_FAILED]: [
    'Check configuration file exists',
    'Verify file permissions',
    'Check for file corruption',
    'Restore from backup'
  ],
  [MCPErrorType.CONFIG_SAVE_FAILED]: [
    'Check disk space',
    'Verify write permissions',
    'Close other applications using the file',
    'Try saving to a different location'
  ],
  [MCPErrorType.SERVER_NOT_FOUND]: [
    'Verify server ID is correct',
    'Check server is in catalog',
    'Refresh server list',
    'Add custom server manually'
  ],
  [MCPErrorType.SERVER_UNAVAILABLE]: [
    'Server may be down for maintenance',
    'Check service status page',
    'Try again later',
    'Use alternative server'
  ],
  [MCPErrorType.SERVER_ERROR]: [
    'Server encountered an error',
    'Try again in a few moments',
    'Check server logs',
    'Contact server administrator'
  ],
  [MCPErrorType.VERSION_MISMATCH]: [
    'Update the MCP client',
    'Update the server package',
    'Check compatibility requirements',
    'Use compatible version'
  ],
  [MCPErrorType.TOOL_NOT_FOUND]: [
    'Verify tool name is correct',
    'Check available tools list',
    'Update server to latest version',
    'Tool may not be supported'
  ],
  [MCPErrorType.TOOL_EXECUTION_FAILED]: [
    'Check tool parameters',
    'Verify required permissions',
    'Check server logs for details',
    'Try with different parameters'
  ],
  [MCPErrorType.INVALID_TOOL_ARGS]: [
    'Review tool parameter requirements',
    'Check parameter types',
    'Verify required parameters are provided',
    'See tool documentation'
  ],
  [MCPErrorType.NETWORK_ERROR]: [
    'Check your internet connection',
    'Verify network settings',
    'Check proxy configuration',
    'Try again'
  ],
  [MCPErrorType.TIMEOUT]: [
    'Operation took too long',
    'Check your connection speed',
    'Try again with a longer timeout',
    'Server may be overloaded'
  ],
  [MCPErrorType.PROCESS_SPAWN_FAILED]: [
    'Check if npx is installed',
    'Verify Node.js is installed',
    'Check system PATH',
    'Try running command manually'
  ],
  [MCPErrorType.PROCESS_CRASHED]: [
    'Server process crashed unexpectedly',
    'Check server logs',
    'Update server package',
    'Report issue to maintainer'
  ],
  [MCPErrorType.UNKNOWN_ERROR]: [
    'An unexpected error occurred',
    'Try again',
    'Check logs for details',
    'Contact support if issue persists'
  ]
}

/**
 * MCPError - Custom error class for MCP operations
 */
class MCPError extends Error {
  /**
   * Create an MCP error
   * @param {string} type - Error type from MCPErrorType
   * @param {string} message - Error message
   * @param {Object} details - Additional error details
   * @param {Error} originalError - Original error if wrapping
   */
  constructor(type, message, details = {}, originalError = null) {
    super(message)
    this.name = 'MCPError'
    this.type = type
    this.details = details
    this.originalError = originalError
    this.timestamp = new Date()
    this.suggestions = RecoverySuggestions[type] || RecoverySuggestions[MCPErrorType.UNKNOWN_ERROR]
    
    // Capture stack trace
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, MCPError)
    }
  }

  /**
   * Convert error to JSON for IPC
   */
  toJSON() {
    return {
      name: this.name,
      type: this.type,
      message: this.message,
      details: this.details,
      suggestions: this.suggestions,
      timestamp: this.timestamp,
      stack: this.stack
    }
  }

  /**
   * Get user-friendly error message
   */
  getUserMessage() {
    return this.message
  }

  /**
   * Get recovery suggestions
   */
  getRecoverySuggestions() {
    return this.suggestions
  }

  /**
   * Check if error is retryable
   */
  isRetryable() {
    const retryableTypes = [
      MCPErrorType.CONNECTION_TIMEOUT,
      MCPErrorType.NETWORK_ERROR,
      MCPErrorType.TIMEOUT,
      MCPErrorType.SERVER_UNAVAILABLE,
      MCPErrorType.SERVER_ERROR
    ]
    return retryableTypes.includes(this.type)
  }

  /**
   * Get retry delay in milliseconds
   */
  getRetryDelay() {
    if (!this.isRetryable()) {
      return null
    }
    
    // Exponential backoff based on attempt number
    const attempt = this.details.attempt || 1
    return Math.min(1000 * Math.pow(2, attempt - 1), 30000) // Max 30 seconds
  }

  /**
   * Static factory methods for common errors
   */
  static connectionFailed(serverId, reason, originalError = null) {
    return new MCPError(
      MCPErrorType.CONNECTION_FAILED,
      `Failed to connect to ${serverId}: ${reason}`,
      { serverId, reason },
      originalError
    )
  }

  static connectionTimeout(serverId, timeout) {
    return new MCPError(
      MCPErrorType.CONNECTION_TIMEOUT,
      `Connection to ${serverId} timed out after ${timeout}ms`,
      { serverId, timeout }
    )
  }

  static authFailed(serverId, reason) {
    return new MCPError(
      MCPErrorType.AUTH_FAILED,
      `Authentication failed for ${serverId}: ${reason}`,
      { serverId, reason }
    )
  }

  static invalidCredentials(serverId) {
    return new MCPError(
      MCPErrorType.INVALID_CREDENTIALS,
      `Invalid credentials for ${serverId}`,
      { serverId }
    )
  }

  static permissionDenied(serverId, resource) {
    return new MCPError(
      MCPErrorType.PERMISSION_DENIED,
      `Permission denied to access ${resource} on ${serverId}`,
      { serverId, resource }
    )
  }

  static serverNotFound(serverId) {
    return new MCPError(
      MCPErrorType.SERVER_NOT_FOUND,
      `Server ${serverId} not found in catalog`,
      { serverId }
    )
  }

  static toolNotFound(serverId, toolName) {
    return new MCPError(
      MCPErrorType.TOOL_NOT_FOUND,
      `Tool ${toolName} not found on ${serverId}`,
      { serverId, toolName }
    )
  }

  static toolExecutionFailed(serverId, toolName, reason, originalError = null) {
    return new MCPError(
      MCPErrorType.TOOL_EXECUTION_FAILED,
      `Failed to execute ${toolName} on ${serverId}: ${reason}`,
      { serverId, toolName, reason },
      originalError
    )
  }

  static versionMismatch(serverId, clientVersion, serverVersion) {
    return new MCPError(
      MCPErrorType.VERSION_MISMATCH,
      `Version mismatch for ${serverId}: client ${clientVersion}, server ${serverVersion}`,
      { serverId, clientVersion, serverVersion }
    )
  }

  static processSpawnFailed(serverId, command, originalError) {
    return new MCPError(
      MCPErrorType.PROCESS_SPAWN_FAILED,
      `Failed to spawn process for ${serverId}: ${command}`,
      { serverId, command },
      originalError
    )
  }

  static fromError(error, serverId = null) {
    // Try to determine error type from error message/code
    const message = error.message || String(error)
    const code = error.code
    
    if (code === 'ECONNREFUSED') {
      return MCPError.connectionFailed(serverId, 'Connection refused', error)
    }
    
    if (code === 'ETIMEDOUT' || message.includes('timeout')) {
      return new MCPError(
        MCPErrorType.CONNECTION_TIMEOUT,
        message,
        { serverId, code },
        error
      )
    }
    
    if (code === 'EACCES' || code === 'EPERM') {
      return new MCPError(
        MCPErrorType.PERMISSION_DENIED,
        message,
        { serverId, code },
        error
      )
    }
    
    if (message.includes('auth') || message.includes('credential')) {
      return new MCPError(
        MCPErrorType.AUTH_FAILED,
        message,
        { serverId },
        error
      )
    }
    
    // Default to unknown error
    return new MCPError(
      MCPErrorType.UNKNOWN_ERROR,
      message,
      { serverId, code },
      error
    )
  }
}

module.exports = {
  MCPError,
  MCPErrorType,
  RecoverySuggestions
}
