// Type definitions for Electron IPC API exposed via preload script

export interface ElectronAPI {
  secureStorage: {
    set: (key: string, value: any) => Promise<{ success: boolean; error?: string }>
    get: (key: string) => Promise<any>
  }
  
  backend: {
    request: (message: BackendMessage) => Promise<BackendResponse>
    onMessage: (callback: (message: any) => void) => () => void
  }
  
  app: {
    getVersion: () => string
    getPlatform: () => string
  }
  
  window: {
    minimize: () => Promise<void>
    maximize: () => Promise<void>
    close: () => Promise<void>
  }
}

export interface BackendMessage {
  id: string
  channel: string
  payload?: any
  timestamp: Date
}

export interface BackendResponse {
  id?: string
  payload?: any
  error?: string
  success?: boolean
  message?: string
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI
    electron?: ElectronAPI
  }
}

export {}
