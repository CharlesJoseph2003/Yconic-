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
  
  apiKeys: {
    set: (provider: string, key: string) => Promise<{ success: boolean; error?: string }>
    get: (provider: string) => Promise<{ success: boolean; key?: string; error?: string }>
    delete: (provider: string) => Promise<{ success: boolean; error?: string }>
    list: () => Promise<{ success: boolean; providers?: any[]; error?: string }>
    test: (provider: string, key: string) => Promise<{ success: boolean; error?: string; accountInfo?: any }>
  }
  
  voice: {
    onTranscript: (callback: (transcript: string) => void) => () => void
    onStatus: (callback: (payload: VoiceStatusPayload) => void) => () => void
  }
  mcp: {
    connect: (serverId: string, config: any) => Promise<{ success: boolean; error?: string; status?: string }>
    disconnect: (serverId: string) => Promise<{ success: boolean; error?: string; status?: string }>
    listStatuses: () => Promise<{ success: boolean; statuses?: Record<string, string>; error?: string }>
    getStatus: (serverId: string) => Promise<{ success: boolean; status?: string; error?: string }>
    getTools: (serverId: string) => Promise<{ success: boolean; tools?: any[]; error?: string }>
    callTool: (serverId: string, toolName: string, args: any) => Promise<{ success: boolean; result?: any; error?: string }>
    getAvailableServers: () => Promise<{ success: boolean; servers?: any[]; error?: string }>
    getServersByCategory: () => Promise<{ success: boolean; serversByCategory?: Record<string, any[]>; error?: string }>
    getServerInfo: (serverId: string) => Promise<{ success: boolean; server?: any; error?: string }>
    searchServers: (query: string) => Promise<{ success: boolean; servers?: any[]; error?: string }>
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

export interface VoiceStatusPayload {
  state: string
  message?: string
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI
    electron?: ElectronAPI
  }
}

export {}
