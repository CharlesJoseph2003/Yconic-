/**
 * ChatService - Frontend service for chat storage operations
 * Communicates with Electron main process via IPC
 */

import type {
  Conversation,
  Message,
  Provider,
  StorageStats,
  ExportOptions,
  SendMessageOptions,
  CreateConversationOptions,
  ChatServiceError
} from '@/types/chat'

class ChatService {
  private isElectron(): boolean {
    return typeof window !== 'undefined' && window.electronAPI !== undefined
  }

  private async handleResponse<T>(promise: Promise<any>): Promise<T> {
    const response = await promise
    if (!response.success) {
      throw new Error(response.error || 'Operation failed')
    }
    return response
  }

  // ==================== Conversation Methods ====================

  /**
   * Create a new conversation
   */
  async createConversation(options: CreateConversationOptions): Promise<string> {
    if (!this.isElectron()) {
      throw new Error('Chat storage is only available in Electron')
    }

    const response = await this.handleResponse<{ conversationId: string }>(
      window.electronAPI.chat.createConversation(options.title, options.provider)
    )
    return response.conversationId
  }

  /**
   * Get conversations with pagination
   */
  async getConversations(limit = 50, offset = 0): Promise<Conversation[]> {
    if (!this.isElectron()) {
      throw new Error('Chat storage is only available in Electron')
    }

    const response = await this.handleResponse<{ conversations: Conversation[] }>(
      window.electronAPI.chat.getConversations(limit, offset)
    )
    return response.conversations
  }

  /**
   * Delete a conversation
   */
  async deleteConversation(conversationId: string): Promise<void> {
    if (!this.isElectron()) {
      throw new Error('Chat storage is only available in Electron')
    }

    await this.handleResponse(
      window.electronAPI.chat.deleteConversation(conversationId)
    )
  }

  /**
   * Update conversation title
   */
  async updateConversationTitle(conversationId: string, title: string): Promise<void> {
    if (!this.isElectron()) {
      throw new Error('Chat storage is only available in Electron')
    }

    await this.handleResponse(
      window.electronAPI.chat.updateTitle(conversationId, title)
    )
  }

  // ==================== Message Methods ====================

  /**
   * Send a message and get AI response
   */
  async sendMessage(options: SendMessageOptions): Promise<{
    userMessageId: string
    assistantMessageId: string
    response: {
      content: string
      model: string
      usage?: {
        promptTokens: number
        completionTokens: number
        totalTokens: number
      }
    }
  }> {
    if (!this.isElectron()) {
      throw new Error('Chat storage is only available in Electron')
    }

    const message = {
      content: options.content,
      metadata: options.images ? { images: options.images } : undefined
    }

    const response = await this.handleResponse<{
      userMessageId: string
      assistantMessageId: string
      response: any
    }>(
      window.electronAPI.chat.sendMessage(options.conversationId, message)
    )

    return response
  }

  /**
   * Get messages for a conversation
   */
  async getMessages(
    conversationId: string,
    limit = 50,
    offset = 0
  ): Promise<Message[]> {
    if (!this.isElectron()) {
      throw new Error('Chat storage is only available in Electron')
    }

    const response = await this.handleResponse<{ messages: Message[] }>(
      window.electronAPI.chat.getMessages(conversationId, limit, offset)
    )
    return response.messages
  }

  // ==================== Provider Methods ====================

  /**
   * Get available AI providers
   */
  async getAvailableProviders(): Promise<Provider[]> {
    if (!this.isElectron()) {
      throw new Error('Chat storage is only available in Electron')
    }

    const response = await this.handleResponse<{ providers: Provider[] }>(
      window.electronAPI.chat.getProviders()
    )
    return response.providers
  }

  /**
   * Validate a provider
   */
  async validateProvider(providerId: string): Promise<boolean> {
    if (!this.isElectron()) {
      throw new Error('Chat storage is only available in Electron')
    }

    const response = await this.handleResponse<{ isValid: boolean }>(
      window.electronAPI.chat.validateProvider(providerId)
    )
    return response.isValid
  }

  // ==================== Maintenance Methods ====================

  /**
   * Export a conversation
   */
  async exportConversation(
    conversationId: string,
    format: 'json' | 'encrypted' = 'json'
  ): Promise<Blob> {
    if (!this.isElectron()) {
      throw new Error('Chat storage is only available in Electron')
    }

    const response = await this.handleResponse<{ data: any }>(
      window.electronAPI.chat.exportConversation(conversationId, format)
    )

    // Convert to Blob for download
    const jsonString = JSON.stringify(response.data, null, 2)
    return new Blob([jsonString], { type: 'application/json' })
  }

  /**
   * Export all data
   */
  async exportAllData(format: 'json' | 'encrypted' = 'json'): Promise<Blob> {
    if (!this.isElectron()) {
      throw new Error('Chat storage is only available in Electron')
    }

    const response = await this.handleResponse<{ data: any }>(
      window.electronAPI.chat.exportAllData(format)
    )

    // Convert to Blob for download
    const jsonString = JSON.stringify(response.data, null, 2)
    return new Blob([jsonString], { type: 'application/json' })
  }

  /**
   * Compact database
   */
  async compactDatabase(): Promise<void> {
    if (!this.isElectron()) {
      throw new Error('Chat storage is only available in Electron')
    }

    await this.handleResponse(
      window.electronAPI.chat.compactDatabase()
    )
  }

  /**
   * Get storage statistics
   */
  async getStorageStats(): Promise<StorageStats> {
    if (!this.isElectron()) {
      throw new Error('Chat storage is only available in Electron')
    }

    const response = await this.handleResponse<{ stats: StorageStats }>(
      window.electronAPI.chat.getStats()
    )
    return response.stats
  }

  /**
   * Delete all chat data
   */
  async deleteAllData(): Promise<void> {
    if (!this.isElectron()) {
      throw new Error('Chat storage is only available in Electron')
    }

    await this.handleResponse(
      window.electronAPI.chat.deleteAllData()
    )
  }

  /**
   * Check if chat storage is available
   */
  isAvailable(): boolean {
    return this.isElectron()
  }
}

// Export singleton instance
export const chatService = new ChatService()
export default chatService
