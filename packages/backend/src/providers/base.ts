/**
 * Base AI Provider Interface
 */

import { APIKeyValidationResult } from '../services/apiKeyService'

export interface AIProvider {
  name: string
  validateKeyFormat(key: string): boolean
  testConnection(key: string): Promise<APIKeyValidationResult>
  makeRequest(key: string, prompt: string, options?: any): Promise<any>
}

export abstract class BaseAIProvider implements AIProvider {
  abstract name: string
  abstract keyPattern: RegExp

  validateKeyFormat(key: string): boolean {
    return this.keyPattern.test(key)
  }

  abstract testConnection(key: string): Promise<APIKeyValidationResult>
  abstract makeRequest(key: string, prompt: string, options?: any): Promise<any>

  /**
   * Handle common HTTP errors
   */
  protected handleError(error: any): APIKeyValidationResult {
    if (error.response) {
      const status = error.response.status
      const data = error.response.data

      switch (status) {
        case 401:
          return {
            isValid: false,
            error: 'Invalid API key or unauthorized access',
          }
        case 429:
          return {
            isValid: false,
            error: 'Rate limit exceeded. Please try again later.',
          }
        case 402:
          return {
            isValid: false,
            error: 'Insufficient credits. Please check your account balance.',
          }
        case 403:
          return {
            isValid: false,
            error: 'Access forbidden. Check your API key permissions.',
          }
        default:
          return {
            isValid: false,
            error: data?.error?.message || `HTTP ${status}: ${error.message}`,
          }
      }
    }

    if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
      return {
        isValid: false,
        error: 'Network error. Please check your internet connection.',
      }
    }

    return {
      isValid: false,
      error: error.message || 'Unknown error occurred',
    }
  }
}
