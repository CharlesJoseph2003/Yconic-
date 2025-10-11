/**
 * Google AI Provider Implementation
 */

import { BaseAIProvider } from './base'
import { APIKeyValidationResult } from '../services/apiKeyService'

export class GoogleAIProvider extends BaseAIProvider {
  name = 'google'
  keyPattern = /^AIza[A-Za-z0-9_-]{35}$/

  async testConnection(key: string): Promise<APIKeyValidationResult> {
    try {
      // Test by listing available models
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1/models?key=${key}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        }
      )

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
          model: data.models?.[0]?.name || 'Gemini',
        },
      }
    } catch (error: any) {
      return this.handleError(error)
    }
  }

  async makeRequest(key: string, prompt: string, options?: any): Promise<any> {
    try {
      const model = options?.model || 'gemini-pro'
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1/models/${model}:generateContent?key=${key}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: prompt,
                  },
                ],
              },
            ],
            ...options,
          }),
        }
      )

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
