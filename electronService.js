// Service for communicating with Electron backend
class ElectronService {
  constructor() {
    this.isElectron = typeof window !== 'undefined' && window.electronAPI;
    this.messageListeners = new Map();
  }

  // Check if running in Electron environment
  isElectronApp() {
    return this.isElectron;
  }

  // Secure storage operations
  async setSecureData(key, value) {
    if (!this.isElectron) {
      console.warn('Secure storage not available outside Electron');
      return { success: false, error: 'Not in Electron environment' };
    }

    try {
      return await window.electronAPI.secureStorage.set(key, value);
    } catch (error) {
      console.error('Failed to set secure data:', error);
      return { success: false, error: error.message };
    }
  }

  async getSecureData(key) {
    if (!this.isElectron) {
      console.warn('Secure storage not available outside Electron');
      return null;
    }

    try {
      return await window.electronAPI.secureStorage.get(key);
    } catch (error) {
      console.error('Failed to get secure data:', error);
      return null;
    }
  }

  // Backend communication
  async sendBackendRequest(channel, payload) {
    if (!this.isElectron) {
      console.warn('Backend communication not available outside Electron');
      return { error: 'Not in Electron environment' };
    }

    try {
      const message = {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        channel,
        payload,
        timestamp: new Date(),
      };

      const response = await window.electronAPI.backend.request(message);
      return response;
    } catch (error) {
      console.error('Backend request failed:', error);
      return { error: error.message };
    }
  }

  // Listen for backend messages
  onBackendMessage(callback) {
    if (!this.isElectron) {
      console.warn('Backend messaging not available outside Electron');
      return () => {};
    }

    return window.electronAPI.backend.onMessage(callback);
  }

  // User configuration methods
  async getUserConfig() {
    return this.sendBackendRequest('get-user-config');
  }

  async setUserConfig(config) {
    return this.sendBackendRequest('set-user-config', config);
  }

  // Task management methods
  async createTask(type, content) {
    return this.sendBackendRequest('create-task', { type, content });
  }

  async getTasks() {
    return this.sendBackendRequest('get-tasks');
  }

  async updateTask(id, updates) {
    return this.sendBackendRequest('update-task', { id, updates });
  }

  async deleteTask(id) {
    return this.sendBackendRequest('delete-task', { id });
  }

  // Service connector methods
  async getConnectors() {
    return this.sendBackendRequest('get-connectors');
  }

  async enableConnector(id, config) {
    return this.sendBackendRequest('enable-connector', { id, config });
  }

  async disableConnector(id) {
    return this.sendBackendRequest('disable-connector', { id });
  }

  // API key management
  async setApiKey(service, key) {
    return this.sendBackendRequest('set-api-key', { service, key });
  }

  async getApiKeys() {
    return this.sendBackendRequest('get-api-keys');
  }

  async deleteApiKey(service) {
    return this.sendBackendRequest('delete-api-key', { service });
  }

  // App information
  getAppVersion() {
    if (!this.isElectron) return '1.0.0';
    return window.electronAPI.app.getVersion();
  }

  getPlatform() {
    if (!this.isElectron) return 'web';
    return window.electronAPI.app.getPlatform();
  }
}

// Create singleton instance
const electronService = new ElectronService();

export default electronService;
