/**
 * Provider configurations for AI services
 * This file defines the supported AI providers and their validation rules
 */

export interface ProviderConfig {
  id: string
  name: string
  displayName: string
  description: string
  keyPattern: RegExp
  keyPrefix: string
  docsUrl: string
  apiBaseUrl: string
  testEndpoint: string
  isEnabled: boolean
}

export const SUPPORTED_PROVIDERS: ProviderConfig[] = [
  {
    id: 'openai',
    name: 'OpenAI',
    displayName: 'OpenAI (GPT-4, GPT-3.5)',
    description: 'GPT models and AI services',
    keyPattern: /^sk-[A-Za-z0-9]{48}$/,
    keyPrefix: 'sk-',
    docsUrl: 'https://platform.openai.com/api-keys',
    apiBaseUrl: 'https://api.openai.com/v1',
    testEndpoint: '/models',
    isEnabled: true,
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    displayName: 'Anthropic (Claude)',
    description: 'Claude AI models',
    keyPattern: /^sk-ant-[A-Za-z0-9-]{95}$/,
    keyPrefix: 'sk-ant-',
    docsUrl: 'https://console.anthropic.com/settings/keys',
    apiBaseUrl: 'https://api.anthropic.com',
    testEndpoint: '/v1/messages',
    isEnabled: true,
  },
  {
    id: 'google',
    name: 'Google AI',
    displayName: 'Google AI (Gemini)',
    description: 'Google Gemini models',
    keyPattern: /^AIza[A-Za-z0-9_-]{35}$/,
    keyPrefix: 'AIza',
    docsUrl: 'https://makersuite.google.com/app/apikey',
    apiBaseUrl: 'https://generativelanguage.googleapis.com',
    testEndpoint: '/v1/models',
    isEnabled: true,
  },
]

/**
 * Get provider configuration by ID
 */
export function getProviderConfig(providerId: string): ProviderConfig | undefined {
  return SUPPORTED_PROVIDERS.find(p => p.id === providerId)
}

/**
 * Get all enabled providers
 */
export function getEnabledProviders(): ProviderConfig[] {
  return SUPPORTED_PROVIDERS.filter(p => p.isEnabled)
}

/**
 * Validate if a provider ID is supported
 */
export function isProviderSupported(providerId: string): boolean {
  return SUPPORTED_PROVIDERS.some(p => p.id === providerId && p.isEnabled)
}
