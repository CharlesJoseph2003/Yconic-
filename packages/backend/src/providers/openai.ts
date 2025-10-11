/**
 * OpenAI Provider Implementation
 */

import { BaseAIProvider } from './base'
import { APIKeyValidationResult } from '../services/apiKeyService'

export class OpenAIProvider extends BaseAIProvider {
  name = 'openai'
  keyPattern = /^sk-[A-Za-z0-9]{48}$/

  async testConnection(key: string): Promise<APIKeyValidationResult> {
    try {
      // Test by fetching available models
      const response = await fetch('https://api.openai.com/v1/models', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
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
          model: data.data?.[0]?.id || 'Available',
        },
      }
    } catch (error: any) {
      return this.handleError(error)
    }
  }

  async makeRequest(key: string, prompt: string, options?: any): Promise<any> {
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: options?.model || 'gpt-3.5-turbo',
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
