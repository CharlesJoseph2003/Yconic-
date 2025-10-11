/**
 * Frontend type definitions for Chat Storage System
 */

export interface Conversation {
  id: string
  title: string
  provider: string
  createdAt: number
  updatedAt: number
  messageCount: number
}

export interface Message {
  id: string
  conversationId: string
  role: 'user' | 'assistant' | 'system'
  content: string
  createdAt: number
  metadata?: Record<string, any>
  images?: Array<{
    id: string
    url: string
    filename: string
    size: number
  }>
}

export interface Provider {
  id: string
  name: string
  type: 'openai' | 'anthropic' | 'google'
  configured: boolean
  models: string[]
}

export interface AIResponse {
  messageId: string
  content: string
  model: string
  usage?: {
    promptTokens: number
    completionTokens: number
    totalTokens: number
  }
}

export interface StorageStats {
  conversationCount: number
  messageCount: number
  databaseSize: number
  lastCompacted?: number
}

export interface ExportOptions {
  format: 'json' | 'encrypted'
  conversationId?: string
}

export interface ChatServiceError {
  type: 'DATABASE_ERROR' | 'ENCRYPTION_ERROR' | 'PROVIDER_ERROR' | 'VALIDATION_ERROR' | 'NOT_FOUND' | 'PERMISSION_DENIED'
  message: string
  details?: any
  recoverable: boolean
}

export interface SendMessageOptions {
  conversationId: string
  content: string
  images?: Array<{
    id: string
    url: string
    filename: string
    size: number
  }>
}

export interface CreateConversationOptions {
  title: string
  provider: string
}
