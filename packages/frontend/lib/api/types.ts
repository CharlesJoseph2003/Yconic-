// Backend API Types

export interface User {
  email: string
  entity_id?: string
  created_at?: string
}

export interface SignupRequest {
  email: string
}

export interface SignupResponse {
  message: string
  email: string
  next_step?: string
}

export interface ConnectServiceRequest {
  email: string
  service: string
}

export interface ConnectServiceResponse {
  auth_url: string
  message: string
  service: string
}

export interface ConnectedService {
  service: string
  connected_at: string
}

export interface ConnectedServicesResponse {
  email: string
  connected_services: ConnectedService[]
}

export interface ChatRequest {
  email: string
  session_id?: string
  message: string
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  created_at?: string
}

export interface ChatResponse {
  session_id: string
  message: string
  response: string
  history: ChatMessage[]
}

export interface ChatSession {
  session_id: string
  created_at: string
  updated_at: string
}

export interface ChatSessionsResponse {
  email: string
  sessions: ChatSession[]
}

export interface ChatHistoryResponse {
  session_id: string
  history: ChatMessage[]
}

export interface QueryRequest {
  email: string
  query: string
}

export interface QueryResponse {
  email: string
  query: string
  result: string
}
