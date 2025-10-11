const keytar = require('keytar')
const sodium = require('libsodium-wrappers')
const { randomBytes } = require('crypto')
const { APP_NAME, KEY_NAME, ERROR_MESSAGES } = require('../constants/chat')

/**
 * EncryptionManager handles all encryption/decryption operations
 * and manages the master encryption key stored in OS keychain
 */
class EncryptionManager {
  constructor() {
    this.initialized = false
    this.masterKey = null
  }

  /**
   * Initialize libsodium and load master key
   */
  async initialize() {
    if (this.initialized) {
      return
    }

    try {
      // Initialize libsodium
      await sodium.ready
      console.log('[EncryptionManager] Libsodium initialized')

      // Load or create master key
      this.masterKey = await this.getOrCreateMasterKey()
      console.log('[EncryptionManager] Master key loaded')

      this.initialized = true
    } catch (error) {
      console.error('[EncryptionManager] Initialization failed:', error)
      throw new Error(`Failed to initialize encryption: ${error.message}`)
    }
  }

  /**
   * Get or create master encryption key from OS keychain
   * @returns {Promise<Buffer>} Master key as Buffer
   */
  async getOrCreateMasterKey() {
    try {
      // Try to get existing key from keychain
      const existingKey = await keytar.getPassword(APP_NAME, KEY_NAME)
      
      if (existingKey) {
        console.log('[EncryptionManager] Retrieved existing master key from keychain')
        return Buffer.from(existingKey, 'base64')
      }

      // Generate new master key (32 bytes for XChaCha20-Poly1305)
      console.log('[EncryptionManager] Generating new master key')
      const masterKey = randomBytes(32)

      // Store in OS keychain
      await keytar.setPassword(APP_NAME, KEY_NAME, masterKey.toString('base64'))
      console.log('[EncryptionManager] Master key stored in keychain')

      return masterKey
    } catch (error) {
      console.error('[EncryptionManager] Failed to get/create master key:', error)
      throw new Error(`Key management failed: ${error.message}`)
    }
  }

  /**
   * Regenerate master key (WARNING: will make existing data unreadable)
   * @returns {Promise<Buffer>} New master key
   */
  async regenerateMasterKey() {
    try {
      console.log('[EncryptionManager] Regenerating master key')
      
      // Generate new key
      const newMasterKey = randomBytes(32)
      
      // Store in keychain
      await keytar.setPassword(APP_NAME, KEY_NAME, newMasterKey.toString('base64'))
      
      // Update instance
      this.masterKey = newMasterKey
      
      console.log('[EncryptionManager] Master key regenerated')
      return newMasterKey
    } catch (error) {
      console.error('[EncryptionManager] Failed to regenerate master key:', error)
      throw new Error(`Key regeneration failed: ${error.message}`)
    }
  }

  /**
   * Delete master key from OS keychain
   * @returns {Promise<void>}
   */
  async deleteMasterKey() {
    try {
      console.log('[EncryptionManager] Deleting master key from keychain')
      await keytar.deletePassword(APP_NAME, KEY_NAME)
      this.masterKey = null
      this.initialized = false
      console.log('[EncryptionManager] Master key deleted')
    } catch (error) {
      console.error('[EncryptionManager] Failed to delete master key:', error)
      throw new Error(`Key deletion failed: ${error.message}`)
    }
  }

  /**
   * Encrypt plaintext using XChaCha20-Poly1305 AEAD
   * @param {string} plaintext - Text to encrypt
   * @param {string} associatedData - Optional associated data for authentication
   * @returns {{nonce: Buffer, ciphertext: Buffer}} Encrypted data
   */
  encrypt(plaintext, associatedData = '') {
    if (!this.initialized || !this.masterKey) {
      throw new Error(ERROR_MESSAGES.DB_NOT_INITIALIZED)
    }

    try {
      // Generate unique nonce (24 bytes for XChaCha20)
      const nonce = sodium.randombytes_buf(
        sodium.crypto_aead_xchacha20poly1305_ietf_NPUBBYTES
      )

      // Encrypt with AEAD
      const ciphertext = sodium.crypto_aead_xchacha20poly1305_ietf_encrypt(
        Buffer.from(plaintext, 'utf8'),
        Buffer.from(associatedData, 'utf8'),
        null, // no secret nonce
        nonce,
        this.masterKey
      )

      return {
        nonce: Buffer.from(nonce),
        ciphertext: Buffer.from(ciphertext)
      }
    } catch (error) {
      console.error('[EncryptionManager] Encryption failed:', error)
      throw new Error(ERROR_MESSAGES.ENCRYPTION_FAILED)
    }
  }

  /**
   * Decrypt ciphertext using XChaCha20-Poly1305 AEAD
   * @param {Buffer} nonce - Nonce used for encryption
   * @param {Buffer} ciphertext - Encrypted data
   * @param {string} associatedData - Optional associated data for authentication
   * @returns {string} Decrypted plaintext
   */
  decrypt(nonce, ciphertext, associatedData = '') {
    if (!this.initialized || !this.masterKey) {
      throw new Error(ERROR_MESSAGES.DB_NOT_INITIALIZED)
    }

    try {
      // Decrypt with AEAD
      const plaintext = sodium.crypto_aead_xchacha20poly1305_ietf_decrypt(
        null, // no secret nonce
        ciphertext,
        Buffer.from(associatedData, 'utf8'),
        nonce,
        this.masterKey
      )

      return Buffer.from(plaintext).toString('utf8')
    } catch (error) {
      console.error('[EncryptionManager] Decryption failed:', error)
      throw new Error(ERROR_MESSAGES.DECRYPTION_FAILED)
    }
  }

  /**
   * Encrypt multiple plaintexts in batch
   * @param {string[]} plaintexts - Array of texts to encrypt
   * @returns {Array<{nonce: Buffer, ciphertext: Buffer}>} Array of encrypted data
   */
  encryptBatch(plaintexts) {
    if (!Array.isArray(plaintexts)) {
      throw new Error(ERROR_MESSAGES.INVALID_INPUT)
    }

    return plaintexts.map(plaintext => this.encrypt(plaintext))
  }

  /**
   * Decrypt multiple ciphertexts in batch
   * @param {Array<{nonce: Buffer, ciphertext: Buffer}>} encryptedData - Array of encrypted data
   * @returns {string[]} Array of decrypted plaintexts
   */
  decryptBatch(encryptedData) {
    if (!Array.isArray(encryptedData)) {
      throw new Error(ERROR_MESSAGES.INVALID_INPUT)
    }

    return encryptedData.map(({ nonce, ciphertext }) => 
      this.decrypt(nonce, ciphertext)
    )
  }

  /**
   * Check if encryption manager is initialized
   * @returns {boolean}
   */
  isInitialized() {
    return this.initialized && this.masterKey !== null
  }
}

module.exports = EncryptionManager
