import type {
  SignupRequest,
  SignupResponse,
  ConnectServiceRequest,
  ConnectServiceResponse,
  ConnectedServicesResponse,
  ChatRequest,
  ChatResponse,
  ChatSessionsResponse,
  ChatHistoryResponse,
  QueryRequest,
  QueryResponse,
} from './types'

const API_BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://127.0.0.1:8000'

class ApiClient {
  private baseUrl: string

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl
  }

  private async request<T>(
    endpoint: string,
    options?: RequestInit,
    signal?: AbortSignal
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`

    const config: RequestInit = {
      ...options,
      signal: signal || options?.signal,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    }

    try {
      const response = await fetch(url, config)

      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'An error occurred' }))
        throw new Error(error.detail || `HTTP ${response.status}: ${response.statusText}`)
      }

      return await response.json()
    } catch (error) {
      if (error instanceof Error) {
        throw error
      }
      throw new Error('An unexpected error occurred')
    }
  }

  // User signup
  async signup(data: SignupRequest): Promise<SignupResponse> {
    return this.request<SignupResponse>('/signup', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  // Connect a service (Gmail, Calendar, etc.)
  async connectService(service: string, data: ConnectServiceRequest): Promise<ConnectServiceResponse> {
    return this.request<ConnectServiceResponse>(`/connect/${service}`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  // Get connected services for user
  async getConnectedServices(email: string): Promise<ConnectedServicesResponse> {
    return this.request<ConnectedServicesResponse>(`/services/${encodeURIComponent(email)}`)
  }

  // Send chat message
  async sendChatMessage(data: ChatRequest, signal?: AbortSignal): Promise<ChatResponse> {
    return this.request<ChatResponse>('/chat/chat', {
      method: 'POST',
      body: JSON.stringify(data),
    }, signal)
  }

  // Get chat sessions for user
  async getChatSessions(email: string): Promise<ChatSessionsResponse> {
    return this.request<ChatSessionsResponse>(`/chat/sessions/${encodeURIComponent(email)}`)
  }

  // Get chat history for a session
  async getChatHistory(sessionId: string): Promise<ChatHistoryResponse> {
    return this.request<ChatHistoryResponse>(`/chat/history/${sessionId}`)
  }

  // Send one-time query (stateless)
  async sendQuery(data: QueryRequest, signal?: AbortSignal): Promise<QueryResponse> {
    return this.request<QueryResponse>('/query', {
      method: 'POST',
      body: JSON.stringify(data),
    }, signal)
  }

  // Disconnect a service
  async disconnectService(service: string, email: string): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/disconnect/${service}?email=${encodeURIComponent(email)}`, {
      method: 'DELETE',
    })
  }

  // Health check
  async healthCheck(): Promise<any> {
    return this.request<any>('/')
  }

  // API Keys Management
  async setApiKey(email: string, provider: string, apiKey: string): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>('/api-keys/set', {
      method: 'POST',
      body: JSON.stringify({ email, provider, api_key: apiKey }),
    })
  }

  async getApiKey(email: string, provider: string): Promise<{ success: boolean; api_key: string; masked_key: string }> {
    return this.request<{ success: boolean; api_key: string; masked_key: string }>(
      `/api-keys/get/${encodeURIComponent(email)}/${provider}`
    )
  }

  async listApiKeys(email: string): Promise<{ success: boolean; providers: any[] }> {
    return this.request<{ success: boolean; providers: any[] }>(
      `/api-keys/list/${encodeURIComponent(email)}`
    )
  }

  async deleteApiKey(email: string, provider: string): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>(
      `/api-keys/delete/${encodeURIComponent(email)}/${provider}`,
      { method: 'DELETE' }
    )
  }

  async testApiKey(email: string, provider: string, apiKey: string): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>('/api-keys/test', {
      method: 'POST',
      body: JSON.stringify({ email, provider, api_key: apiKey }),
    })
  }
}

export const apiClient = new ApiClient(API_BASE_URL)
