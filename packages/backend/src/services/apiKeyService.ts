/**
 * API Key Service
 * Manages API key retrieval and caching
 */

export interface APIKeyValidationResult {
  isValid: boolean
  error?: string
  accountInfo?: {
    email?: string
    organization?: string
    credits?: number
    model?: string
  }
}

interface CachedKey {
  key: string
  timestamp: number
}

export class APIKeyService {
  private keyCache: Map<string, CachedKey>
  private cacheTimeout: number = 5 * 60 * 1000 // 5 minutes
  private mainProcess: any // Reference to main process for IPC

  constructor(mainProcess?: any) {
    this.keyCache = new Map()
    this.mainProcess = mainProcess
  }

  /**
   * Get API key for a provider
   * Uses cache-first strategy with 5-minute timeout
   */
  async getKey(provider: string): Promise<string | null> {
    // Check cache first
    const cached = this.keyCache.get(provider)
    
    if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
      return cached.key
    }

    // Request from main process if available
    if (this.mainProcess) {
      try {
        // In a real implementation, this would use IPC to request from main process
        // For now, we'll return null and implement this when integrating
        console.log(`Requesting API key for ${provider} from main process`)
        return null
      } catch (error) {
        console.error(`Failed to get API key for ${provider}:`, error)
        return null
      }
    }

    return null
  }

  /**
   * Cache an API key
   */
  cacheKey(provider: string, key: string): void {
    this.keyCache.set(provider, {
      key,
      timestamp: Date.now(),
    })
  }

  /**
   * Clear cached key for a provider
   */
  clearCache(provider?: string): void {
    if (provider) {
      this.keyCache.delete(provider)
    } else {
      this.keyCache.clear()
    }
  }

  /**
   * Check if a key is cached and valid
   */
  isCached(provider: string): boolean {
    const cached = this.keyCache.get(provider)
    return cached !== undefined && Date.now() - cached.timestamp < this.cacheTimeout
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; providers: string[] } {
    return {
      size: this.keyCache.size,
      providers: Array.from(this.keyCache.keys()),
    }
  }

  /**
   * Validate API key (to be implemented by provider-specific classes)
   */
  async validateKey(provider: string, key: string): Promise<APIKeyValidationResult> {
    // This will be implemented by provider-specific classes
    return {
      isValid: false,
      error: 'Validation not implemented',
    }
  }

  /**
   * Test connection with API key
   */
  async testConnection(provider: string, key: string): Promise<APIKeyValidationResult> {
    // This will be implemented by provider-specific classes
    return {
      isValid: false,
      error: 'Test connection not implemented',
    }
  }
}

export default APIKeyService
