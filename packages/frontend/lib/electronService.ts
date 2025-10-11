import type { ElectronAPI, BackendMessage, BackendResponse } from './electron'

// Service for communicating with Electron backend
class ElectronService {
  private isElectron: boolean
  private messageListeners: Map<string, Function>

  constructor() {
    this.isElectron = typeof window !== 'undefined' && window.electronAPI !== undefined
    this.messageListeners = new Map()
  }

  // Check if running in Electron environment
  isElectronApp(): boolean {
    return this.isElectron
  }

  // Get the Electron API (with safety check)
  private getAPI(): ElectronAPI | null {
    if (typeof window === 'undefined' || !window.electronAPI) {
      return null
    }
    return window.electronAPI
  }

  // Secure storage operations
  async setSecureData(key: string, value: any): Promise<{ success: boolean; error?: string }> {
    const api = this.getAPI()
    if (!api) {
      console.warn('Secure storage not available outside Electron')
      return { success: false, error: 'Not in Electron environment' }
    }

    try {
      return await api.secureStorage.set(key, value)
    } catch (error) {
      console.error('Failed to set secure data:', error)
      return { success: false, error: (error as Error).message }
    }
  }

  async getSecureData(key: string): Promise<any> {
    const api = this.getAPI()
    if (!api) {
      console.warn('Secure storage not available outside Electron')
      return null
    }

    try {
      return await api.secureStorage.get(key)
    } catch (error) {
      console.error('Failed to get secure data:', error)
      return null
    }
  }

  // Backend communication
  async sendBackendRequest(channel: string, payload?: any): Promise<BackendResponse> {
    const api = this.getAPI()
    if (!api) {
      console.warn('Backend communication not available outside Electron')
      return { error: 'Not in Electron environment' }
    }

    try {
      const message: BackendMessage = {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        channel,
        payload,
        timestamp: new Date(),
      }

      const response = await api.backend.request(message)
      return response
    } catch (error) {
      console.error('Backend request failed:', error)
      return { error: (error as Error).message }
    }
  }

  // Listen for backend messages
  onBackendMessage(callback: (message: any) => void): () => void {
    const api = this.getAPI()
    if (!api) {
      console.warn('Backend messaging not available outside Electron')
      return () => { }
    }

    return api.backend.onMessage(callback)
  }

  // User configuration methods
  async getUserConfig(): Promise<BackendResponse> {
    return this.sendBackendRequest('get-user-config')
  }

  async setUserConfig(config: any): Promise<BackendResponse> {
    return this.sendBackendRequest('set-user-config', config)
  }

  // Task management methods
  async createTask(type: string, content: string): Promise<BackendResponse> {
    return this.sendBackendRequest('create-task', { type, content })
  }

  async getTasks(): Promise<BackendResponse> {
    return this.sendBackendRequest('get-tasks')
  }

  async updateTask(id: string, updates: any): Promise<BackendResponse> {
    return this.sendBackendRequest('update-task', { id, updates })
  }

  async deleteTask(id: string): Promise<BackendResponse> {
    return this.sendBackendRequest('delete-task', { id })
  }

  // Service connector methods
  async getConnectors(): Promise<BackendResponse> {
    return this.sendBackendRequest('get-connectors')
  }

  async enableConnector(id: string, config?: any): Promise<BackendResponse> {
    return this.sendBackendRequest('enable-connector', { id, config })
  }

  async disableConnector(id: string): Promise<BackendResponse> {
    return this.sendBackendRequest('disable-connector', { id })
  }

  // API key management
  async setApiKey(service: string, key: string): Promise<BackendResponse> {
    return this.sendBackendRequest('set-api-key', { service, key })
  }

  async getApiKeys(): Promise<BackendResponse> {
    return this.sendBackendRequest('get-api-keys')
  }

  async deleteApiKey(service: string): Promise<BackendResponse> {
    return this.sendBackendRequest('delete-api-key', { service })
  }

  // App information
  getAppVersion(): string {
    const api = this.getAPI()
    if (!api) return '1.0.0'
    return api.app.getVersion()
  }

  getPlatform(): string {
    const api = this.getAPI()
    if (!api) return 'web'
    return api.app.getPlatform()
  }

  // Window controls
  async minimizeWindow(): Promise<void> {
    const api = this.getAPI()
    if (!api) return
    await api.window.minimize()
  }

  async maximizeWindow(): Promise<void> {
    const api = this.getAPI()
    if (!api) return
    await api.window.maximize()
  }

  async closeWindow(): Promise<void> {
    const api = this.getAPI()
    if (!api) return
    await api.window.close()
  }
}

// Create singleton instance
const electronService = new ElectronService()

export default electronService
export { ElectronService }
