const { v4: uuidv4 } = require('uuid')
const fs = require('fs')
const path = require('path')
const DatabaseManager = require('../database/DatabaseManager')
const EncryptionManager = require('../database/EncryptionManager')
const { ERROR_MESSAGES, EXPORT_FORMATS } = require('../constants/chat')

/**
 * ChatStorageService orchestrates database and encryption operations
 * for chat storage functionality
 */
class ChatStorageService {
  constructor() {
    this.databaseManager = new DatabaseManager()
    this.encryptionManager = new EncryptionManager()
    this.initialized = false
  }

  /**
   * Initialize both database and encryption managers
   */
  async initialize() {
    if (this.initialized) {
      return
    }

    try {
      console.log('[ChatStorageService] Initializing...')
      
      // Initialize encryption first (needed for database operations)
      await this.encryptionManager.initialize()
      
      // Initialize database
      this.databaseManager.initialize()
      
      this.initialized = true
      console.log('[ChatStorageService] Initialized successfully')
    } catch (error) {
      console.error('[ChatStorageService] Initialization failed:', error)
      throw error
    }
  }

  /**
   * Create a new conversation
   * @param {string} title - Conversation title
   * @param {string} provider - AI provider ID
   * @returns {Promise<string>} Conversation ID
   */
  async createConversation(title, provider) {
    if (!this.initialized) {
      throw new Error(ERROR_MESSAGES.DB_NOT_INITIALIZED)
    }

    try {
      const conversationId = uuidv4()
      this.databaseManager.createConversation(conversationId, title, provider)
      
      console.log(`[ChatStorageService] Created conversation: ${conversationId}`)
      return conversationId
    } catch (error) {
      console.error('[ChatStorageService] Failed to create conversation:', error)
      throw error
    }
  }

  /**
   * Get conversations with pagination
   * @param {number} limit - Maximum number of conversations
   * @param {number} offset - Number of conversations to skip
   * @returns {Promise<Array>} Array of conversations
   */
  async getConversations(limit = 50, offset = 0) {
    if (!this.initialized) {
      throw new Error(ERROR_MESSAGES.DB_NOT_INITIALIZED)
    }

    try {
      const conversations = this.databaseManager.getConversations(limit, offset)
      return conversations.map(conv => ({
        id: conv.id,
        title: conv.title,
        provider: conv.provider,
        createdAt: conv.created_at,
        updatedAt: conv.updated_at,
        messageCount: conv.message_count
      }))
    } catch (error) {
      console.error('[ChatStorageService] Failed to get conversations:', error)
      throw error
    }
  }

  /**
   * Delete a conversation
   * @param {string} conversationId - Conversation ID
   * @returns {Promise<void>}
   */
  async deleteConversation(conversationId) {
    if (!this.initialized) {
      throw new Error(ERROR_MESSAGES.DB_NOT_INITIALIZED)
    }

    try {
      this.databaseManager.deleteConversation(conversationId)
      console.log(`[ChatStorageService] Deleted conversation: ${conversationId}`)
    } catch (error) {
      console.error('[ChatStorageService] Failed to delete conversation:', error)
      throw error
    }
  }

  /**
   * Update conversation title
   * @param {string} conversationId - Conversation ID
   * @param {string} title - New title
   * @returns {Promise<void>}
   */
  async updateConversationTitle(conversationId, title) {
    if (!this.initialized) {
      throw new Error(ERROR_MESSAGES.DB_NOT_INITIALIZED)
    }

    try {
      this.databaseManager.updateConversationTitle(conversationId, title)
      console.log(`[ChatStorageService] Updated conversation title: ${conversationId}`)
    } catch (error) {
      console.error('[ChatStorageService] Failed to update conversation title:', error)
      throw error
    }
  }

  /**
   * Save a message (encrypts before storing)
   * @param {string} conversationId - Conversation ID
   * @param {Object} message - Message object
   * @returns {Promise<string>} Message ID
   */
  async saveMessage(conversationId, message) {
    if (!this.initialized) {
      throw new Error(ERROR_MESSAGES.DB_NOT_INITIALIZED)
    }

    try {
      const messageId = message.id || uuidv4()
      
      // Encrypt message content
      const { nonce, ciphertext } = this.encryptionManager.encrypt(
        message.content,
        messageId // Use message ID as associated data
      )

      // Prepare metadata if present
      const metadataJson = message.metadata ? JSON.stringify(message.metadata) : null

      // Store encrypted message
      this.databaseManager.insertMessage(
        messageId,
        conversationId,
        message.role,
        nonce,
        ciphertext,
        metadataJson
      )

      console.log(`[ChatStorageService] Saved message: ${messageId}`)
      return messageId
    } catch (error) {
      console.error('[ChatStorageService] Failed to save message:', error)
      throw error
    }
  }

  /**
   * Get messages for a conversation (decrypts after retrieval)
   * @param {string} conversationId - Conversation ID
   * @param {number} limit - Maximum number of messages
   * @param {number} offset - Number of messages to skip
   * @returns {Promise<Array>} Array of decrypted messages
   */
  async getMessages(conversationId, limit = 50, offset = 0) {
    if (!this.initialized) {
      throw new Error(ERROR_MESSAGES.DB_NOT_INITIALIZED)
    }

    try {
      const encryptedMessages = this.databaseManager.getMessages(conversationId, limit, offset)
      
      // Decrypt messages
      const messages = encryptedMessages.map(msg => {
        try {
          const content = this.encryptionManager.decrypt(
            msg.nonce,
            msg.ciphertext,
            msg.id // Use message ID as associated data
          )

          return {
            id: msg.id,
            conversationId: msg.conversation_id,
            role: msg.role,
            content,
            createdAt: msg.created_at,
            metadata: msg.metadata_json ? JSON.parse(msg.metadata_json) : undefined
          }
        } catch (decryptError) {
          console.error(`[ChatStorageService] Failed to decrypt message ${msg.id}:`, decryptError)
          // Return placeholder for failed decryption
          return {
            id: msg.id,
            conversationId: msg.conversation_id,
            role: msg.role,
            content: '[Decryption failed]',
            createdAt: msg.created_at,
            error: true
          }
        }
      })

      return messages
    } catch (error) {
      console.error('[ChatStorageService] Failed to get messages:', error)
      throw error
    }
  }

  /**
   * Export a conversation
   * @param {string} conversationId - Conversation ID
   * @param {string} format - Export format ('json' or 'encrypted')
   * @returns {Promise<Object>} Export data
   */
  async exportConversation(conversationId, format = EXPORT_FORMATS.JSON) {
    if (!this.initialized) {
      throw new Error(ERROR_MESSAGES.DB_NOT_INITIALIZED)
    }

    try {
      const conversation = this.databaseManager.getConversation(conversationId)
      if (!conversation) {
        throw new Error(ERROR_MESSAGES.CONVERSATION_NOT_FOUND)
      }

      if (format === EXPORT_FORMATS.ENCRYPTED) {
        // For encrypted export, just return the conversation metadata
        // The actual DB file contains encrypted data
        return {
          version: '1.0',
          exportedAt: Date.now(),
          format: 'encrypted',
          conversation: {
            id: conversation.id,
            title: conversation.title,
            provider: conversation.provider,
            createdAt: conversation.created_at,
            messageCount: conversation.message_count
          }
        }
      }

      // For JSON export, decrypt all messages
      const messages = await this.getMessages(conversationId, 1000, 0)
      
      return {
        version: '1.0',
        exportedAt: Date.now(),
        format: 'json',
        conversation: {
          id: conversation.id,
          title: conversation.title,
          provider: conversation.provider,
          createdAt: conversation.created_at,
          updatedAt: conversation.updated_at,
          messageCount: conversation.message_count
        },
        messages: messages.map(msg => ({
          id: msg.id,
          role: msg.role,
          content: msg.content,
          createdAt: msg.createdAt,
          metadata: msg.metadata
        }))
      }
    } catch (error) {
      console.error('[ChatStorageService] Failed to export conversation:', error)
      throw error
    }
  }

  /**
   * Export all data
   * @param {string} format - Export format ('json' or 'encrypted')
   * @returns {Promise<Object>} Export data
   */
  async exportAllData(format = EXPORT_FORMATS.JSON) {
    if (!this.initialized) {
      throw new Error(ERROR_MESSAGES.DB_NOT_INITIALIZED)
    }

    try {
      if (format === EXPORT_FORMATS.ENCRYPTED) {
        // For encrypted export, backup the database file
        const stats = this.databaseManager.getStats()
        return {
          version: '1.0',
          exportedAt: Date.now(),
          format: 'encrypted',
          stats
        }
      }

      // For JSON export, get all conversations and messages
      const conversations = await this.getConversations(1000, 0)
      const allData = {
        version: '1.0',
        exportedAt: Date.now(),
        format: 'json',
        conversations: []
      }

      for (const conv of conversations) {
        const messages = await this.getMessages(conv.id, 1000, 0)
        allData.conversations.push({
          ...conv,
          messages
        })
      }

      return allData
    } catch (error) {
      console.error('[ChatStorageService] Failed to export all data:', error)
      throw error
    }
  }

  /**
   * Compact database
   * @returns {Promise<void>}
   */
  async compactDatabase() {
    if (!this.initialized) {
      throw new Error(ERROR_MESSAGES.DB_NOT_INITIALIZED)
    }

    try {
      console.log('[ChatStorageService] Compacting database...')
      this.databaseManager.vacuum()
      console.log('[ChatStorageService] Database compacted successfully')
    } catch (error) {
      console.error('[ChatStorageService] Failed to compact database:', error)
      throw error
    }
  }

  /**
   * Get storage statistics
   * @returns {Promise<Object>} Storage stats
   */
  async getStorageStats() {
    if (!this.initialized) {
      throw new Error(ERROR_MESSAGES.DB_NOT_INITIALIZED)
    }

    try {
      return this.databaseManager.getStats()
    } catch (error) {
      console.error('[ChatStorageService] Failed to get storage stats:', error)
      throw error
    }
  }

  /**
   * Delete all data (database and encryption key)
   * @returns {Promise<void>}
   */
  async deleteAllData() {
    try {
      console.log('[ChatStorageService] Deleting all data...')
      
      // Close and destroy database
      this.databaseManager.destroy()
      
      // Delete encryption key from keychain
      await this.encryptionManager.deleteMasterKey()
      
      this.initialized = false
      console.log('[ChatStorageService] All data deleted successfully')
    } catch (error) {
      console.error('[ChatStorageService] Failed to delete all data:', error)
      throw error
    }
  }

  /**
   * Check if service is initialized
   * @returns {boolean}
   */
  isInitialized() {
    return this.initialized
  }
}

module.exports = ChatStorageService
