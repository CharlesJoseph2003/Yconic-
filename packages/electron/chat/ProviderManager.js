const keytar = require('keytar')
const OpenAI = require('openai')
const { ERROR_MESSAGES } = require('../constants/chat')

const APP_NAME = 'Julie'

/**
 * ProviderManager handles AI provider selection and API calls
 */
class ProviderManager {
  constructor() {
    this.providers = {
      openai: {
        id: 'openai',
        name: 'OpenAI',
        type: 'openai',
        models: ['gpt-4', 'gpt-4-turbo-preview', 'gpt-3.5-turbo'],
        keyName: 'openai-api-key'
      },
      anthropic: {
        id: 'anthropic',
        name: 'Anthropic',
        type: 'anthropic',
        models: ['claude-3-opus', 'claude-3-sonnet', 'claude-3-haiku'],
        keyName: 'anthropic-api-key'
      },
      google: {
        id: 'google',
        name: 'Google AI',
        type: 'google',
        models: ['gemini-pro', 'gemini-pro-vision'],
        keyName: 'google-api-key'
      }
    }
    
    this.clients = {}
  }

  /**
   * Get available providers (those with configured API keys)
   * @returns {Promise<Array>} Array of available providers
   */
  async getAvailableProviders() {
    try {
      const availableProviders = []

      for (const [id, provider] of Object.entries(this.providers)) {
        const apiKey = await keytar.getPassword(APP_NAME, provider.keyName)
        availableProviders.push({
          ...provider,
          configured: !!apiKey
        })
      }

      return availableProviders
    } catch (error) {
      console.error('[ProviderManager] Failed to get available providers:', error)
      throw error
    }
  }

  /**
   * Get a specific provider
   * @param {string} providerId - Provider ID
   * @returns {Promise<Object>} Provider object
   */
  async getProvider(providerId) {
    const provider = this.providers[providerId]
    if (!provider) {
      throw new Error(`Provider not found: ${providerId}`)
    }

    const apiKey = await keytar.getPassword(APP_NAME, provider.keyName)
    return {
      ...provider,
      configured: !!apiKey
    }
  }

  /**
   * Get or create OpenAI client
   * @param {string} apiKey - OpenAI API key
   * @returns {OpenAI} OpenAI client instance
   */
  getOpenAIClient(apiKey) {
    if (!this.clients.openai || this.clients.openai.apiKey !== apiKey) {
      this.clients.openai = new OpenAI({
        apiKey,
        dangerouslyAllowBrowser: false // We're in Node.js
      })
    }
    return this.clients.openai
  }

  /**
   * Send a message to an AI provider
   * @param {string} providerId - Provider ID
   * @param {Array} messages - Array of message objects
   * @param {Object} options - Additional options (model, temperature, etc.)
   * @returns {Promise<Object>} AI response
   */
  async sendMessage(providerId, messages, options = {}) {
    try {
      const provider = this.providers[providerId]
      if (!provider) {
        throw new Error(`Provider not found: ${providerId}`)
      }

      // Get API key from keychain
      const apiKey = await keytar.getPassword(APP_NAME, provider.keyName)
      if (!apiKey) {
        throw new Error(ERROR_MESSAGES.PROVIDER_NOT_CONFIGURED)
      }

      // Route to appropriate provider
      switch (provider.type) {
        case 'openai':
          return await this.sendOpenAIMessage(apiKey, messages, options)
        
        case 'anthropic':
          return await this.sendAnthropicMessage(apiKey, messages, options)
        
        case 'google':
          return await this.sendGoogleMessage(apiKey, messages, options)
        
        default:
          throw new Error(`Unsupported provider type: ${provider.type}`)
      }
    } catch (error) {
      console.error(`[ProviderManager] Failed to send message to ${providerId}:`, error)
      throw error
    }
  }

  /**
   * Send message to OpenAI
   * @param {string} apiKey - OpenAI API key
   * @param {Array} messages - Message array
   * @param {Object} options - Options
   * @returns {Promise<Object>} Response
   */
  async sendOpenAIMessage(apiKey, messages, options = {}) {
    try {
      const client = this.getOpenAIClient(apiKey)
      
      const response = await client.chat.completions.create({
        model: options.model || 'gpt-3.5-turbo',
        messages: messages.map(msg => ({
          role: msg.role,
          content: msg.content
        })),
        temperature: options.temperature || 0.7,
        max_tokens: options.maxTokens || 2000
      })

      const choice = response.choices[0]
      
      return {
        content: choice.message.content,
        model: response.model,
        usage: {
          promptTokens: response.usage.prompt_tokens,
          completionTokens: response.usage.completion_tokens,
          totalTokens: response.usage.total_tokens
        },
        finishReason: choice.finish_reason
      }
    } catch (error) {
      console.error('[ProviderManager] OpenAI API error:', error)
      throw new Error(`OpenAI API error: ${error.message}`)
    }
  }

  /**
   * Send message to Anthropic (placeholder - requires @anthropic-ai/sdk)
   * @param {string} apiKey - Anthropic API key
   * @param {Array} messages - Message array
   * @param {Object} options - Options
   * @returns {Promise<Object>} Response
   */
  async sendAnthropicMessage(apiKey, messages, options = {}) {
    // TODO: Implement Anthropic API integration
    // Requires: npm install @anthropic-ai/sdk
    throw new Error('Anthropic integration not yet implemented')
  }

  /**
   * Send message to Google AI (placeholder - requires @google/generative-ai)
   * @param {string} apiKey - Google API key
   * @param {Array} messages - Message array
   * @param {Object} options - Options
   * @returns {Promise<Object>} Response
   */
  async sendGoogleMessage(apiKey, messages, options = {}) {
    // TODO: Implement Google AI integration
    // Requires: npm install @google/generative-ai
    throw new Error('Google AI integration not yet implemented')
  }

  /**
   * Stream a message response (for real-time streaming)
   * @param {string} providerId - Provider ID
   * @param {Array} messages - Message array
   * @param {Object} options - Options
   * @param {Function} onChunk - Callback for each chunk
   * @returns {Promise<void>}
   */
  async streamMessage(providerId, messages, options = {}, onChunk) {
    try {
      const provider = this.providers[providerId]
      if (!provider) {
        throw new Error(`Provider not found: ${providerId}`)
      }

      const apiKey = await keytar.getPassword(APP_NAME, provider.keyName)
      if (!apiKey) {
        throw new Error(ERROR_MESSAGES.PROVIDER_NOT_CONFIGURED)
      }

      if (provider.type === 'openai') {
        await this.streamOpenAIMessage(apiKey, messages, options, onChunk)
      } else {
        throw new Error(`Streaming not yet implemented for ${provider.type}`)
      }
    } catch (error) {
      console.error(`[ProviderManager] Failed to stream message to ${providerId}:`, error)
      throw error
    }
  }

  /**
   * Stream OpenAI message
   * @param {string} apiKey - OpenAI API key
   * @param {Array} messages - Message array
   * @param {Object} options - Options
   * @param {Function} onChunk - Callback for each chunk
   * @returns {Promise<void>}
   */
  async streamOpenAIMessage(apiKey, messages, options = {}, onChunk) {
    try {
      const client = this.getOpenAIClient(apiKey)
      
      const stream = await client.chat.completions.create({
        model: options.model || 'gpt-3.5-turbo',
        messages: messages.map(msg => ({
          role: msg.role,
          content: msg.content
        })),
        temperature: options.temperature || 0.7,
        max_tokens: options.maxTokens || 2000,
        stream: true
      })

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content
        if (content) {
          onChunk(content)
        }
      }
    } catch (error) {
      console.error('[ProviderManager] OpenAI streaming error:', error)
      throw new Error(`OpenAI streaming error: ${error.message}`)
    }
  }

  /**
   * Validate a provider (check if API key works)
   * @param {string} providerId - Provider ID
   * @returns {Promise<boolean>} True if valid
   */
  async validateProvider(providerId) {
    try {
      const provider = this.providers[providerId]
      if (!provider) {
        return false
      }

      const apiKey = await keytar.getPassword(APP_NAME, provider.keyName)
      if (!apiKey) {
        return false
      }

      // Try a simple API call to validate
      if (provider.type === 'openai') {
        const client = this.getOpenAIClient(apiKey)
        await client.models.list()
        return true
      }

      // For other providers, just check if key exists for now
      return true
    } catch (error) {
      console.error(`[ProviderManager] Provider validation failed for ${providerId}:`, error)
      return false
    }
  }

  /**
   * Test connection to a provider
   * @param {string} providerId - Provider ID
   * @returns {Promise<boolean>} True if connection successful
   */
  async testConnection(providerId) {
    try {
      return await this.validateProvider(providerId)
    } catch (error) {
      console.error(`[ProviderManager] Connection test failed for ${providerId}:`, error)
      return false
    }
  }
}

module.exports = ProviderManager
