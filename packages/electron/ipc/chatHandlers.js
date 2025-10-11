const { ipcMain } = require('electron')
const ChatStorageService = require('../chat/ChatStorageService')
const ProviderManager = require('../chat/ProviderManager')

// Initialize services
const chatStorage = new ChatStorageService()
const providerManager = new ProviderManager()

// Initialize chat storage on first use
let initPromise = null
async function ensureInitialized() {
  if (!initPromise) {
    initPromise = chatStorage.initialize()
  }
  await initPromise
}

/**
 * Register all chat-related IPC handlers
 */
function registerChatHandlers() {
  console.log('[ChatHandlers] Registering IPC handlers...')

  // ==================== Conversation Handlers ====================

  /**
   * Create a new conversation
   */
  ipcMain.handle('chat:createConversation', async (event, title, provider) => {
    try {
      await ensureInitialized()
      
      // Validate inputs
      if (!title || typeof title !== 'string') {
        throw new Error('Invalid title')
      }
      if (!provider || typeof provider !== 'string') {
        throw new Error('Invalid provider')
      }

      const conversationId = await chatStorage.createConversation(title, provider)
      
      return {
        success: true,
        conversationId
      }
    } catch (error) {
      console.error('[ChatHandlers] createConversation error:', error)
      return {
        success: false,
        error: error.message
      }
    }
  })

  /**
   * Get conversations with pagination
   */
  ipcMain.handle('chat:getConversations', async (event, limit = 50, offset = 0) => {
    try {
      await ensureInitialized()
      
      const conversations = await chatStorage.getConversations(limit, offset)
      
      return {
        success: true,
        conversations
      }
    } catch (error) {
      console.error('[ChatHandlers] getConversations error:', error)
      return {
        success: false,
        error: error.message
      }
    }
  })

  /**
   * Delete a conversation
   */
  ipcMain.handle('chat:deleteConversation', async (event, conversationId) => {
    try {
      await ensureInitialized()
      
      if (!conversationId || typeof conversationId !== 'string') {
        throw new Error('Invalid conversation ID')
      }

      await chatStorage.deleteConversation(conversationId)
      
      return {
        success: true
      }
    } catch (error) {
      console.error('[ChatHandlers] deleteConversation error:', error)
      return {
        success: false,
        error: error.message
      }
    }
  })

  /**
   * Update conversation title
   */
  ipcMain.handle('chat:updateTitle', async (event, conversationId, title) => {
    try {
      await ensureInitialized()
      
      if (!conversationId || typeof conversationId !== 'string') {
        throw new Error('Invalid conversation ID')
      }
      if (!title || typeof title !== 'string') {
        throw new Error('Invalid title')
      }

      await chatStorage.updateConversationTitle(conversationId, title)
      
      return {
        success: true
      }
    } catch (error) {
      console.error('[ChatHandlers] updateTitle error:', error)
      return {
        success: false,
        error: error.message
      }
    }
  })

  // ==================== Message Handlers ====================

  /**
   * Send a message (save to DB and call AI provider)
   */
  ipcMain.handle('chat:sendMessage', async (event, conversationId, message, options = {}) => {
    try {
      await ensureInitialized()
      
      if (!conversationId || typeof conversationId !== 'string') {
        throw new Error('Invalid conversation ID')
      }
      if (!message || !message.content) {
        throw new Error('Invalid message')
      }

      // Save user message
      const userMessageId = await chatStorage.saveMessage(conversationId, {
        role: 'user',
        content: message.content,
        metadata: message.metadata
      })

      // Get conversation to know which provider to use
      const conversations = await chatStorage.getConversations(1000, 0)
      const conversation = conversations.find(c => c.id === conversationId)
      
      if (!conversation) {
        throw new Error('Conversation not found')
      }

      // Get conversation history for context
      const messages = await chatStorage.getMessages(conversationId, 10, 0)
      
      // Prepare messages for AI provider
      const aiMessages = messages.map(msg => ({
        role: msg.role,
        content: msg.content
      }))

      // Call AI provider
      const aiResponse = await providerManager.sendMessage(
        conversation.provider,
        aiMessages,
        options
      )

      // Save AI response
      const assistantMessageId = await chatStorage.saveMessage(conversationId, {
        role: 'assistant',
        content: aiResponse.content,
        metadata: {
          model: aiResponse.model,
          usage: aiResponse.usage
        }
      })

      return {
        success: true,
        userMessageId,
        assistantMessageId,
        response: {
          content: aiResponse.content,
          model: aiResponse.model,
          usage: aiResponse.usage
        }
      }
    } catch (error) {
      console.error('[ChatHandlers] sendMessage error:', error)
      return {
        success: false,
        error: error.message
      }
    }
  })

  /**
   * Get messages for a conversation
   */
  ipcMain.handle('chat:getMessages', async (event, conversationId, limit = 50, offset = 0) => {
    try {
      await ensureInitialized()
      
      if (!conversationId || typeof conversationId !== 'string') {
        throw new Error('Invalid conversation ID')
      }

      const messages = await chatStorage.getMessages(conversationId, limit, offset)
      
      return {
        success: true,
        messages
      }
    } catch (error) {
      console.error('[ChatHandlers] getMessages error:', error)
      return {
        success: false,
        error: error.message
      }
    }
  })

  // ==================== Provider Handlers ====================

  /**
   * Get available providers
   */
  ipcMain.handle('chat:getProviders', async (event) => {
    try {
      const providers = await providerManager.getAvailableProviders()
      
      return {
        success: true,
        providers
      }
    } catch (error) {
      console.error('[ChatHandlers] getProviders error:', error)
      return {
        success: false,
        error: error.message
      }
    }
  })

  /**
   * Validate a provider
   */
  ipcMain.handle('chat:validateProvider', async (event, providerId) => {
    try {
      if (!providerId || typeof providerId !== 'string') {
        throw new Error('Invalid provider ID')
      }

      const isValid = await providerManager.validateProvider(providerId)
      
      return {
        success: true,
        isValid
      }
    } catch (error) {
      console.error('[ChatHandlers] validateProvider error:', error)
      return {
        success: false,
        error: error.message
      }
    }
  })

  // ==================== Maintenance Handlers ====================

  /**
   * Export a conversation
   */
  ipcMain.handle('chat:exportConversation', async (event, conversationId, format = 'json') => {
    try {
      await ensureInitialized()
      
      if (!conversationId || typeof conversationId !== 'string') {
        throw new Error('Invalid conversation ID')
      }

      const exportData = await chatStorage.exportConversation(conversationId, format)
      
      return {
        success: true,
        data: exportData
      }
    } catch (error) {
      console.error('[ChatHandlers] exportConversation error:', error)
      return {
        success: false,
        error: error.message
      }
    }
  })

  /**
   * Export all data
   */
  ipcMain.handle('chat:exportAllData', async (event, format = 'json') => {
    try {
      await ensureInitialized()
      
      const exportData = await chatStorage.exportAllData(format)
      
      return {
        success: true,
        data: exportData
      }
    } catch (error) {
      console.error('[ChatHandlers] exportAllData error:', error)
      return {
        success: false,
        error: error.message
      }
    }
  })

  /**
   * Compact database
   */
  ipcMain.handle('chat:compactDatabase', async (event) => {
    try {
      await ensureInitialized()
      
      await chatStorage.compactDatabase()
      
      return {
        success: true
      }
    } catch (error) {
      console.error('[ChatHandlers] compactDatabase error:', error)
      return {
        success: false,
        error: error.message
      }
    }
  })

  /**
   * Get storage statistics
   */
  ipcMain.handle('chat:getStats', async (event) => {
    try {
      await ensureInitialized()
      
      const stats = await chatStorage.getStorageStats()
      
      return {
        success: true,
        stats
      }
    } catch (error) {
      console.error('[ChatHandlers] getStats error:', error)
      return {
        success: false,
        error: error.message
      }
    }
  })

  /**
   * Delete all data
   */
  ipcMain.handle('chat:deleteAllData', async (event) => {
    try {
      await ensureInitialized()
      
      await chatStorage.deleteAllData()
      
      // Reset init promise so it can be reinitialized
      initPromise = null
      
      return {
        success: true
      }
    } catch (error) {
      console.error('[ChatHandlers] deleteAllData error:', error)
      return {
        success: false,
        error: error.message
      }
    }
  })

  console.log('[ChatHandlers] IPC handlers registered successfully')
}

module.exports = { registerChatHandlers }
