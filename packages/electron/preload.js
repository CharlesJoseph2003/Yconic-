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

  // Voice transcription events
  voice: {
    onTranscript: (callback) => {
      const subscription = (_event, transcript) => callback(transcript);
      ipcRenderer.on('voice-transcript', subscription);

      return () => {
        ipcRenderer.removeListener('voice-transcript', subscription);
      };
    },
  },
});

// Security: Remove any Node.js APIs from the window object
delete window.require;
delete window.exports;
delete window.module;
