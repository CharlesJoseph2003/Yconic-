/**
 * Anthropic Provider Implementation
 */

import { BaseAIProvider } from './base'
import { APIKeyValidationResult } from '../services/apiKeyService'

export class AnthropicProvider extends BaseAIProvider {
  name = 'anthropic'
  keyPattern = /^sk-ant-[A-Za-z0-9-]{95}$/

  async testConnection(key: string): Promise<APIKeyValidationResult> {
    try {
      // Test with a minimal message request
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'claude-3-haiku-20240307',
          max_tokens: 1,
          messages: [
            {
              role: 'user',
              content: 'Hi',
            },
          ],
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        return this.handleError({
          response: {
            status: response.status,
            data: error,
          },
        })
      }

      const data = await response.json()

      return {
        isValid: true,
        accountInfo: {
          model: data.model || 'Claude',
        },
      }
    } catch (error: any) {
      return this.handleError(error)
    }
  }

  async makeRequest(key: string, prompt: string, options?: any): Promise<any> {
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: options?.model || 'claude-3-haiku-20240307',
          max_tokens: options?.max_tokens || 1024,
          messages: [
            {
              role: 'user',
              content: prompt,
            },
          ],
          ...options,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || 'Request failed')
      }

      return await response.json()
    } catch (error: any) {
      throw error
    }
  }
}
