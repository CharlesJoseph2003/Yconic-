const { safeStorage } = require('electron');

/**
 * SecureStorageManager handles encrypted storage of API keys using OS-level secure storage
 * - macOS: Keychain
 * - Windows: Credential Manager (DPAPI)
 * - Linux: Secret Service API (libsecret)
 */
class SecureStorageManager {
  constructor() {
    this.keyPrefix = 'ai-assistant-api-key-';
    this.metadataKey = 'ai-assistant-api-keys-metadata';
    this.cache = new Map();
  }

  /**
   * Check if encryption is available on this system
   */
  isAvailable() {
    return safeStorage.isEncryptionAvailable();
  }

  /**
   * Store an API key securely
   * @param {string} provider - Provider ID (e.g., 'openai', 'anthropic')
   * @param {string} key - The API key to store
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async setKey(provider, key) {
    try {
      if (!this.isAvailable()) {
        throw new Error('Secure storage is not available on this system');
      }

      if (!provider || typeof provider !== 'string') {
        throw new Error('Invalid provider');
      }

      if (!key || typeof key !== 'string') {
        throw new Error('Invalid API key');
      }

      // Encrypt the key
      const encrypted = safeStorage.encryptString(key);
      
      // Store in a simple in-memory map (in production, you'd use electron-store or similar)
      // For now, we'll use a Map that persists during the app session
      const storageKey = this.keyPrefix + provider;
      this.cache.set(storageKey, {
        encrypted: encrypted.toString('base64'),
        provider,
        createdAt: new Date().toISOString(),
        maskedKey: this.maskKey(key)
      });

      // Update metadata
      await this.updateMetadata(provider, {
        createdAt: new Date().toISOString(),
        maskedKey: this.maskKey(key),
        isActive: true
      });

      return { success: true };
    } catch (error) {
      console.error('Failed to set API key:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Retrieve an API key
   * @param {string} provider - Provider ID
   * @returns {Promise<{success: boolean, key?: string, error?: string}>}
   */
  async getKey(provider) {
    try {
      if (!this.isAvailable()) {
        throw new Error('Secure storage is not available on this system');
      }

      const storageKey = this.keyPrefix + provider;
      const stored = this.cache.get(storageKey);

      if (!stored) {
        return { success: false, error: 'API key not found' };
      }

      // Decrypt the key
      const encryptedBuffer = Buffer.from(stored.encrypted, 'base64');
      const decrypted = safeStorage.decryptString(encryptedBuffer);

      return { success: true, key: decrypted };
    } catch (error) {
      console.error('Failed to get API key:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete an API key
   * @param {string} provider - Provider ID
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async deleteKey(provider) {
    try {
      const storageKey = this.keyPrefix + provider;
      
      if (!this.cache.has(storageKey)) {
        return { success: false, error: 'API key not found' };
      }

      this.cache.delete(storageKey);
      
      // Update metadata
      await this.removeFromMetadata(provider);

      return { success: true };
    } catch (error) {
      console.error('Failed to delete API key:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * List all configured providers
   * @returns {Promise<{success: boolean, providers?: Array, error?: string}>}
   */
  async listProviders() {
    try {
      const metadata = this.cache.get(this.metadataKey) || {};
      const providers = Object.keys(metadata).map(provider => ({
        provider,
        maskedKey: metadata[provider].maskedKey,
        isActive: metadata[provider].isActive,
        createdAt: metadata[provider].createdAt,
        lastTested: metadata[provider].lastTested,
        testResult: metadata[provider].testResult
      }));

      return { success: true, providers };
    } catch (error) {
      console.error('Failed to list providers:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Update metadata for a provider
   * @private
   */
  async updateMetadata(provider, data) {
    const metadata = this.cache.get(this.metadataKey) || {};
    metadata[provider] = {
      ...metadata[provider],
      ...data
    };
    this.cache.set(this.metadataKey, metadata);
  }

  /**
   * Remove provider from metadata
   * @private
   */
  async removeFromMetadata(provider) {
    const metadata = this.cache.get(this.metadataKey) || {};
    delete metadata[provider];
    this.cache.set(this.metadataKey, metadata);
  }

  /**
   * Update test result for a provider
   */
  async updateTestResult(provider, testResult) {
    await this.updateMetadata(provider, {
      lastTested: new Date().toISOString(),
      testResult
    });
  }

  /**
   * Mask an API key for display
   * @param {string} key - The API key to mask
   * @returns {string} Masked key (e.g., "sk-...xyz123")
   */
  maskKey(key) {
    if (!key || key.length <= 8) {
      return '***';
    }
    
    // Show first 3-4 chars and last 4 chars
    const prefixLength = key.startsWith('sk-') ? 6 : 4;
    const prefix = key.substring(0, prefixLength);
    const suffix = key.substring(key.length - 4);
    
    return `${prefix}...${suffix}`;
  }

  /**
   * Clear all keys from memory (called on app quit)
   */
  clearCache() {
    this.cache.clear();
  }
}

module.exports = SecureStorageManager;
