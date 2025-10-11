/**
 * Provider Registry
 * Exports all AI provider implementations
 */

import { AIProvider } from './base'
import { OpenAIProvider } from './openai'
import { AnthropicProvider } from './anthropic'
import { GoogleAIProvider } from './google'

// Registry of all available providers
const providers: Record<string, AIProvider> = {
  openai: new OpenAIProvider(),
  anthropic: new AnthropicProvider(),
  google: new GoogleAIProvider(),
}

/**
 * Get provider instance by ID
 */
export function getProvider(providerId: string): AIProvider | undefined {
  return providers[providerId]
}

/**
 * Get all available providers
 */
export function getAllProviders(): AIProvider[] {
  return Object.values(providers)
}

/**
 * Check if provider is supported
 */
export function isProviderSupported(providerId: string): boolean {
  return providerId in providers
}

export { OpenAIProvider, AnthropicProvider, GoogleAIProvider }
export type { AIProvider }
