const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Secure storage operations
  secureStorage: {
    set: (key, value) => ipcRenderer.invoke('secure-storage-set', key, value),
    get: (key) => ipcRenderer.invoke('secure-storage-get', key),
  },

  // Backend communication
  backend: {
    request: (message) => ipcRenderer.invoke('backend-request', message),
    onMessage: (callback) => {
      const subscription = (event, message) => callback(message);
      ipcRenderer.on('backend-message', subscription);
      
      // Return unsubscribe function
      return () => {
        ipcRenderer.removeListener('backend-message', subscription);
      };
    },
  },

  // App information
  app: {
    getVersion: () => process.env.npm_package_version || '1.0.0',
    getPlatform: () => process.platform,
  },

  // Window controls (if needed)
  window: {
    minimize: () => ipcRenderer.invoke('window-minimize'),
    maximize: () => ipcRenderer.invoke('window-maximize'),
    close: () => ipcRenderer.invoke('window-close'),
  },

  // API Key management
  apiKeys: {
    set: (provider, key) => ipcRenderer.invoke('api-key-set', { provider, key }),
    get: (provider) => ipcRenderer.invoke('api-key-get', { provider }),
    delete: (provider) => ipcRenderer.invoke('api-key-delete', { provider }),
    list: () => ipcRenderer.invoke('api-key-list'),
    test: (provider, key) => ipcRenderer.invoke('api-key-test', { provider, key }),
  },

  // MCP (Model Context Protocol) operations
  mcp: {
    connect: (serverId, config) => ipcRenderer.invoke('mcp-connect', { serverId, config }),
    disconnect: (serverId) => ipcRenderer.invoke('mcp-disconnect', serverId),
    listStatuses: () => ipcRenderer.invoke('mcp-list-statuses'),
    getStatus: (serverId) => ipcRenderer.invoke('mcp-get-status', serverId),
    getTools: (serverId) => ipcRenderer.invoke('mcp-get-tools', serverId),
    callTool: (serverId, toolName, args) => ipcRenderer.invoke('mcp-call-tool', { serverId, toolName, args }),
    getAvailableServers: () => ipcRenderer.invoke('mcp-get-available-servers'),
    getServersByCategory: () => ipcRenderer.invoke('mcp-get-servers-by-category'),
    getServerInfo: (serverId) => ipcRenderer.invoke('mcp-get-server-info', serverId),
    searchServers: (query) => ipcRenderer.invoke('mcp-search-servers', query),
    retryConnection: (serverId, maxAttempts) => ipcRenderer.invoke('mcp-retry-connection', { serverId, maxAttempts }),
    getLastError: (serverId) => ipcRenderer.invoke('mcp-get-last-error', serverId),
    addCustomServer: (serverConfig) => ipcRenderer.invoke('mcp-add-custom-server', serverConfig),
    removeCustomServer: (serverId) => ipcRenderer.invoke('mcp-remove-custom-server', serverId),
    updateCustomServer: (serverId, updates) => ipcRenderer.invoke('mcp-update-custom-server', { serverId, updates }),
  },

  // Dialog operations
  dialog: {
    showOpenDialog: (options) => ipcRenderer.invoke('dialog-show-open', options),
    showSaveDialog: (options) => ipcRenderer.invoke('dialog-show-save', options),
  },

  // Chat storage operations
  chat: {
    // Conversations
    createConversation: (title, provider) => ipcRenderer.invoke('chat:createConversation', title, provider),
    getConversations: (limit, offset) => ipcRenderer.invoke('chat:getConversations', limit, offset),
    deleteConversation: (conversationId) => ipcRenderer.invoke('chat:deleteConversation', conversationId),
    updateTitle: (conversationId, title) => ipcRenderer.invoke('chat:updateTitle', conversationId, title),
    
    // Messages
    sendMessage: (conversationId, message, options) => ipcRenderer.invoke('chat:sendMessage', conversationId, message, options),
    getMessages: (conversationId, limit, offset) => ipcRenderer.invoke('chat:getMessages', conversationId, limit, offset),
    
    // Providers
    getProviders: () => ipcRenderer.invoke('chat:getProviders'),
    validateProvider: (providerId) => ipcRenderer.invoke('chat:validateProvider', providerId),
    
    // Maintenance
    exportConversation: (conversationId, format) => ipcRenderer.invoke('chat:exportConversation', conversationId, format),
    exportAllData: (format) => ipcRenderer.invoke('chat:exportAllData', format),
    compactDatabase: () => ipcRenderer.invoke('chat:compactDatabase'),
    getStats: () => ipcRenderer.invoke('chat:getStats'),
    deleteAllData: () => ipcRenderer.invoke('chat:deleteAllData'),
  },
});

// Security: Remove any Node.js APIs from the window object
delete window.require;
delete window.exports;
delete window.module;
