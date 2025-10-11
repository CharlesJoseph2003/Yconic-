/**
 * Validation utilities for API keys
 */

import { getProviderConfig } from '../config/providers'

export interface ValidationResult {
  isValid: boolean
  error?: string
  provider?: string
}

/**
 * Validate API key format for a specific provider
 */
export function validateKeyFormat(provider: string, key: string): ValidationResult {
  // Check if provider is supported
  const config = getProviderConfig(provider)
  
  if (!config) {
    return {
      isValid: false,
      error: `Unsupported provider: ${provider}`,
    }
  }

  // Check if key is provided
  if (!key || typeof key !== 'string') {
    return {
      isValid: false,
      error: 'API key is required',
    }
  }

  // Trim whitespace
  const trimmedKey = key.trim()

  // Check if key is empty after trimming
  if (trimmedKey.length === 0) {
    return {
      isValid: false,
      error: 'API key cannot be empty',
    }
  }

  // Validate against provider's pattern
  if (!config.keyPattern.test(trimmedKey)) {
    return {
      isValid: false,
      error: `Invalid ${config.name} API key format. Expected format: ${config.keyPrefix}...`,
    }
  }

  return {
    isValid: true,
    provider: config.name,
  }
}

/**
 * Validate multiple keys at once
 */
export function validateKeys(keys: Record<string, string>): Record<string, ValidationResult> {
  const results: Record<string, ValidationResult> = {}
  
  for (const [provider, key] of Object.entries(keys)) {
    results[provider] = validateKeyFormat(provider, key)
  }
  
  return results
}

/**
 * Sanitize API key for logging (mask sensitive parts)
 */
export function sanitizeKey(key: string): string {
  if (!key || key.length <= 8) {
    return '***'
  }
  
  const prefixLength = key.startsWith('sk-') ? 6 : 4
  const prefix = key.substring(0, prefixLength)
  const suffix = key.substring(key.length - 4)
  
  return `${prefix}...${suffix}`
}

/**
 * Check if a string contains an API key pattern
 */
export function containsApiKey(text: string): boolean {
  const patterns = [
    /sk-[A-Za-z0-9]{48}/,           // OpenAI
    /sk-ant-[A-Za-z0-9-]{95}/,      // Anthropic
    /AIza[A-Za-z0-9_-]{35}/,        // Google AI
  ]
  
  return patterns.some(pattern => pattern.test(text))
}

/**
 * Sanitize text by replacing API keys with masked versions
 */
export function sanitizeText(text: string): string {
  let sanitized = text
  
  // Replace OpenAI keys
  sanitized = sanitized.replace(/sk-[A-Za-z0-9]{48}/g, (match) => sanitizeKey(match))
  
  // Replace Anthropic keys
  sanitized = sanitized.replace(/sk-ant-[A-Za-z0-9-]{95}/g, (match) => sanitizeKey(match))
  
  // Replace Google AI keys
  sanitized = sanitized.replace(/AIza[A-Za-z0-9_-]{35}/g, (match) => sanitizeKey(match))
  
  return sanitized
}
