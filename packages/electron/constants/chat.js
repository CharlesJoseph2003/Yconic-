/**
 * Constants for Chat Storage System
 */

const APP_NAME = 'Julie'
const KEY_NAME = 'master-encryption-key'

// Database configuration
const DB_CONFIG = {
  JOURNAL_MODE: 'WAL',
  SYNCHRONOUS: 'NORMAL',
  CACHE_SIZE: -2000, // 2MB
  TEMP_STORE: 'MEMORY',
}

// Schema version
const CURRENT_SCHEMA_VERSION = 1

// Pagination defaults
const DEFAULT_PAGE_SIZE = 50
const MAX_PAGE_SIZE = 100

// Performance settings
const ENCRYPTION_BATCH_SIZE = 100
const MESSAGE_LOAD_LIMIT = 50

// Export formats
const EXPORT_FORMATS = {
  JSON: 'json',
  ENCRYPTED: 'encrypted',
}

// Error messages
const ERROR_MESSAGES = {
  DB_NOT_INITIALIZED: 'Database not initialized',
  ENCRYPTION_FAILED: 'Failed to encrypt data',
  DECRYPTION_FAILED: 'Failed to decrypt data',
  KEY_NOT_FOUND: 'Encryption key not found',
  CONVERSATION_NOT_FOUND: 'Conversation not found',
  MESSAGE_NOT_FOUND: 'Message not found',
  PROVIDER_NOT_CONFIGURED: 'Provider not configured',
  INVALID_INPUT: 'Invalid input provided',
}

module.exports = {
  APP_NAME,
  KEY_NAME,
  DB_CONFIG,
  CURRENT_SCHEMA_VERSION,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  ENCRYPTION_BATCH_SIZE,
  MESSAGE_LOAD_LIMIT,
  EXPORT_FORMATS,
  ERROR_MESSAGES,
}
