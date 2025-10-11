/**
 * Type definitions for Chat Storage System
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
}

export interface EncryptedMessage {
  id: string
  conversationId: string
  role: string
  nonce: Buffer
  ciphertext: Buffer
  createdAt: number
  metadataJson?: string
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

export interface ExportData {
  version: string
  exportedAt: number
  conversations: Conversation[]
  messages: Message[]
}

export enum ChatErrorType {
  DATABASE_ERROR = 'DATABASE_ERROR',
  ENCRYPTION_ERROR = 'ENCRYPTION_ERROR',
  PROVIDER_ERROR = 'PROVIDER_ERROR',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  NOT_FOUND = 'NOT_FOUND',
  PERMISSION_DENIED = 'PERMISSION_DENIED'
}

export class ChatError extends Error {
  constructor(
    public type: ChatErrorType,
    message: string,
    public details?: any,
    public recoverable: boolean = true
  ) {
    super(message)
    this.name = 'ChatError'
  }
}

export interface EncryptedData {
  nonce: Buffer
  ciphertext: Buffer
}

export interface DatabaseConfig {
  dbPath: string
  enableWAL: boolean
  cacheSize: number
}

export interface MigrationScript {
  version: number
  up: (db: any) => void
  down?: (db: any) => void
}
