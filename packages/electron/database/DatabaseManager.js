const Database = require('better-sqlite3')
const path = require('path')
const fs = require('fs')
const { app } = require('electron')
const { 
  DB_CONFIG, 
  CURRENT_SCHEMA_VERSION, 
  ERROR_MESSAGES 
} = require('../constants/chat')

/**
 * DatabaseManager handles all SQLite database operations
 */
class DatabaseManager {
  constructor(dbPath = null) {
    this.db = null
    this.dbPath = dbPath || this.getDefaultDbPath()
    this.initialized = false
  }

  /**
   * Get default database path based on platform
   * @returns {string} Database file path
   */
  getDefaultDbPath() {
    const userDataPath = app.getPath('userData')
    return path.join(userDataPath, 'chat.db')
  }

  /**
   * Initialize database connection and schema
   */
  initialize() {
    if (this.initialized) {
      return
    }

    try {
      // Ensure directory exists
      const dbDir = path.dirname(this.dbPath)
      if (!fs.existsSync(dbDir)) {
        fs.mkdirSync(dbDir, { recursive: true })
      }

      // Open database connection
      this.db = new Database(this.dbPath)
      console.log(`[DatabaseManager] Database opened at: ${this.dbPath}`)

      // Apply PRAGMAs for performance and safety
      this.applyPragmas()

      // Create schema if needed
      this.createSchema()

      // Run migrations
      this.runMigrations()

      this.initialized = true
      console.log('[DatabaseManager] Database initialized successfully')
    } catch (error) {
      console.error('[DatabaseManager] Initialization failed:', error)
      throw new Error(`Database initialization failed: ${error.message}`)
    }
  }

  /**
   * Apply SQLite PRAGMAs for optimal performance
   */
  applyPragmas() {
    try {
      this.db.pragma(`journal_mode = ${DB_CONFIG.JOURNAL_MODE}`)
      this.db.pragma(`synchronous = ${DB_CONFIG.SYNCHRONOUS}`)
      this.db.pragma('foreign_keys = ON')
      this.db.pragma(`temp_store = ${DB_CONFIG.TEMP_STORE}`)
      this.db.pragma(`cache_size = ${DB_CONFIG.CACHE_SIZE}`)
      
      console.log('[DatabaseManager] PRAGMAs applied successfully')
    } catch (error) {
      console.error('[DatabaseManager] Failed to apply PRAGMAs:', error)
      throw error
    }
  }

  /**
   * Create database schema
   */
  createSchema() {
    try {
      // Schema version table
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS schema_version (
          version INTEGER PRIMARY KEY,
          applied_at INTEGER NOT NULL
        )
      `)

      // Conversations table
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS conversations (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          provider TEXT NOT NULL,
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL,
          message_count INTEGER DEFAULT 0
        )
      `)

      this.db.exec(`
        CREATE INDEX IF NOT EXISTS idx_conversations_updated 
        ON conversations(updated_at DESC)
      `)

      // Messages table
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS messages (
          id TEXT PRIMARY KEY,
          conversation_id TEXT NOT NULL,
          role TEXT NOT NULL,
          nonce BLOB NOT NULL,
          ciphertext BLOB NOT NULL,
          created_at INTEGER NOT NULL,
          metadata_json TEXT,
          FOREIGN KEY(conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
        )
      `)

      this.db.exec(`
        CREATE INDEX IF NOT EXISTS idx_messages_conversation 
        ON messages(conversation_id, created_at)
      `)

      // Settings table
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL,
          updated_at INTEGER NOT NULL
        )
      `)

      console.log('[DatabaseManager] Schema created successfully')
    } catch (error) {
      console.error('[DatabaseManager] Schema creation failed:', error)
      throw error
    }
  }

  /**
   * Run database migrations
   */
  runMigrations() {
    try {
      // Get current schema version
      const currentVersion = this.getCurrentSchemaVersion()
      
      if (currentVersion >= CURRENT_SCHEMA_VERSION) {
        console.log(`[DatabaseManager] Schema is up to date (v${currentVersion})`)
        return
      }

      console.log(`[DatabaseManager] Running migrations from v${currentVersion} to v${CURRENT_SCHEMA_VERSION}`)

      // Define migrations
      const migrations = this.getMigrations()

      // Run pending migrations
      for (const migration of migrations) {
        if (migration.version > currentVersion) {
          console.log(`[DatabaseManager] Applying migration v${migration.version}`)
          migration.up(this.db)
          this.setSchemaVersion(migration.version)
        }
      }

      console.log('[DatabaseManager] Migrations completed successfully')
    } catch (error) {
      console.error('[DatabaseManager] Migration failed:', error)
      throw error
    }
  }

  /**
   * Get current schema version
   * @returns {number} Current schema version
   */
  getCurrentSchemaVersion() {
    try {
      const row = this.db.prepare('SELECT MAX(version) as version FROM schema_version').get()
      return row?.version || 0
    } catch (error) {
      // Table doesn't exist yet
      return 0
    }
  }

  /**
   * Set schema version
   * @param {number} version - Schema version to set
   */
  setSchemaVersion(version) {
    const stmt = this.db.prepare(`
      INSERT INTO schema_version (version, applied_at) 
      VALUES (?, ?)
    `)
    stmt.run(version, Date.now())
  }

  /**
   * Get migration scripts
   * @returns {Array} Array of migration objects
   */
  getMigrations() {
    return [
      {
        version: 1,
        up: (db) => {
          // Initial schema - already created in createSchema()
          console.log('[Migration v1] Initial schema')
        }
      }
      // Future migrations will be added here
    ]
  }

  /**
   * Create a new conversation
   * @param {string} id - Conversation ID
   * @param {string} title - Conversation title
   * @param {string} provider - AI provider ID
   */
  createConversation(id, title, provider) {
    if (!this.initialized) {
      throw new Error(ERROR_MESSAGES.DB_NOT_INITIALIZED)
    }

    const stmt = this.db.prepare(`
      INSERT INTO conversations (id, title, provider, created_at, updated_at, message_count)
      VALUES (?, ?, ?, ?, ?, 0)
    `)

    const now = Date.now()
    stmt.run(id, title, provider, now, now)
  }

  /**
   * Get conversations with pagination
   * @param {number} limit - Maximum number of conversations to return
   * @param {number} offset - Number of conversations to skip
   * @returns {Array} Array of conversation objects
   */
  getConversations(limit = 50, offset = 0) {
    if (!this.initialized) {
      throw new Error(ERROR_MESSAGES.DB_NOT_INITIALIZED)
    }

    const stmt = this.db.prepare(`
      SELECT id, title, provider, created_at, updated_at, message_count
      FROM conversations
      ORDER BY updated_at DESC
      LIMIT ? OFFSET ?
    `)

    return stmt.all(limit, offset)
  }

  /**
   * Get a single conversation by ID
   * @param {string} id - Conversation ID
   * @returns {Object|null} Conversation object or null
   */
  getConversation(id) {
    if (!this.initialized) {
      throw new Error(ERROR_MESSAGES.DB_NOT_INITIALIZED)
    }

    const stmt = this.db.prepare(`
      SELECT id, title, provider, created_at, updated_at, message_count
      FROM conversations
      WHERE id = ?
    `)

    return stmt.get(id)
  }

  /**
   * Update conversation title
   * @param {string} id - Conversation ID
   * @param {string} title - New title
   */
  updateConversationTitle(id, title) {
    if (!this.initialized) {
      throw new Error(ERROR_MESSAGES.DB_NOT_INITIALIZED)
    }

    const stmt = this.db.prepare(`
      UPDATE conversations
      SET title = ?, updated_at = ?
      WHERE id = ?
    `)

    stmt.run(title, Date.now(), id)
  }

  /**
   * Delete a conversation (cascade deletes messages)
   * @param {string} id - Conversation ID
   */
  deleteConversation(id) {
    if (!this.initialized) {
      throw new Error(ERROR_MESSAGES.DB_NOT_INITIALIZED)
    }

    const stmt = this.db.prepare('DELETE FROM conversations WHERE id = ?')
    stmt.run(id)
  }

  /**
   * Insert an encrypted message
   * @param {string} messageId - Message ID
   * @param {string} conversationId - Conversation ID
   * @param {string} role - Message role (user/assistant/system)
   * @param {Buffer} nonce - Encryption nonce
   * @param {Buffer} ciphertext - Encrypted message content
   * @param {string} metadataJson - Optional metadata as JSON string
   */
  insertMessage(messageId, conversationId, role, nonce, ciphertext, metadataJson = null) {
    if (!this.initialized) {
      throw new Error(ERROR_MESSAGES.DB_NOT_INITIALIZED)
    }

    const transaction = this.db.transaction(() => {
      // Insert message
      const insertStmt = this.db.prepare(`
        INSERT INTO messages (id, conversation_id, role, nonce, ciphertext, created_at, metadata_json)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `)
      insertStmt.run(messageId, conversationId, role, nonce, ciphertext, Date.now(), metadataJson)

      // Update conversation message count and updated_at
      const updateStmt = this.db.prepare(`
        UPDATE conversations
        SET message_count = message_count + 1, updated_at = ?
        WHERE id = ?
      `)
      updateStmt.run(Date.now(), conversationId)
    })

    transaction()
  }

  /**
   * Get messages for a conversation with pagination
   * @param {string} conversationId - Conversation ID
   * @param {number} limit - Maximum number of messages to return
   * @param {number} offset - Number of messages to skip
   * @returns {Array} Array of encrypted message objects
   */
  getMessages(conversationId, limit = 50, offset = 0) {
    if (!this.initialized) {
      throw new Error(ERROR_MESSAGES.DB_NOT_INITIALIZED)
    }

    const stmt = this.db.prepare(`
      SELECT id, conversation_id, role, nonce, ciphertext, created_at, metadata_json
      FROM messages
      WHERE conversation_id = ?
      ORDER BY created_at ASC
      LIMIT ? OFFSET ?
    `)

    return stmt.all(conversationId, limit, offset)
  }

  /**
   * Delete a message
   * @param {string} messageId - Message ID
   */
  deleteMessage(messageId) {
    if (!this.initialized) {
      throw new Error(ERROR_MESSAGES.DB_NOT_INITIALIZED)
    }

    const stmt = this.db.prepare('DELETE FROM messages WHERE id = ?')
    stmt.run(messageId)
  }

  /**
   * Compact database (VACUUM)
   */
  vacuum() {
    if (!this.initialized) {
      throw new Error(ERROR_MESSAGES.DB_NOT_INITIALIZED)
    }

    console.log('[DatabaseManager] Running VACUUM...')
    this.db.exec('VACUUM')
    console.log('[DatabaseManager] VACUUM completed')
  }

  /**
   * Backup database to specified path
   * @param {string} destinationPath - Path to save backup
   */
  backup(destinationPath) {
    if (!this.initialized) {
      throw new Error(ERROR_MESSAGES.DB_NOT_INITIALIZED)
    }

    try {
      // Close current connection
      this.db.close()

      // Copy file
      fs.copyFileSync(this.dbPath, destinationPath)
      console.log(`[DatabaseManager] Backup created at: ${destinationPath}`)

      // Reopen connection
      this.db = new Database(this.dbPath)
      this.applyPragmas()
    } catch (error) {
      console.error('[DatabaseManager] Backup failed:', error)
      // Reopen connection even if backup failed
      this.db = new Database(this.dbPath)
      this.applyPragmas()
      throw error
    }
  }

  /**
   * Get database statistics
   * @returns {Object} Statistics object
   */
  getStats() {
    if (!this.initialized) {
      throw new Error(ERROR_MESSAGES.DB_NOT_INITIALIZED)
    }

    const conversationCount = this.db.prepare('SELECT COUNT(*) as count FROM conversations').get().count
    const messageCount = this.db.prepare('SELECT COUNT(*) as count FROM messages').get().count
    
    let databaseSize = 0
    try {
      const stats = fs.statSync(this.dbPath)
      databaseSize = stats.size
    } catch (error) {
      console.error('[DatabaseManager] Failed to get file size:', error)
    }

    return {
      conversationCount,
      messageCount,
      databaseSize
    }
  }

  /**
   * Close database connection
   */
  close() {
    if (this.db) {
      this.db.close()
      this.initialized = false
      console.log('[DatabaseManager] Database closed')
    }
  }

  /**
   * Destroy database (delete file)
   */
  destroy() {
    try {
      this.close()
      
      if (fs.existsSync(this.dbPath)) {
        fs.unlinkSync(this.dbPath)
        console.log('[DatabaseManager] Database file deleted')
      }

      // Also delete WAL and SHM files if they exist
      const walPath = `${this.dbPath}-wal`
      const shmPath = `${this.dbPath}-shm`
      
      if (fs.existsSync(walPath)) {
        fs.unlinkSync(walPath)
      }
      if (fs.existsSync(shmPath)) {
        fs.unlinkSync(shmPath)
      }
    } catch (error) {
      console.error('[DatabaseManager] Destroy failed:', error)
      throw error
    }
  }
}

module.exports = DatabaseManager
