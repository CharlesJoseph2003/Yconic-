# Design Document: Chat Storage Integration with API Keys

## Overview

This design implements a privacy-first, local-only chat storage system that integrates with the existing API keys infrastructure. The system uses SQLite for local storage with app-level encryption using XChaCha20-Poly1305 AEAD, stores encryption keys in the OS keychain, and exposes a minimal IPC API to the renderer process.

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Renderer Process                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ ChatInterface│  │ Conversations│  │  API Keys    │      │
│  │  Component   │  │   Sidebar    │  │   Manager    │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                  │                  │              │
│         └──────────────────┴──────────────────┘              │
│                            │                                 │
│                    ┌───────▼────────┐                        │
│                    │  IPC Bridge    │                        │
│                    │ (contextBridge)│                        │
│                    └───────┬────────┘                        │
└────────────────────────────┼──────────────────────────────────┘
                             │
┌────────────────────────────┼──────────────────────────────────┐
│                     Main Process                              │
│                    ┌───────▼────────┐                         │
│                    │  IPC Handlers  │                         │
│                    └───────┬────────┘                         │
│                            │                                  │
│         ┌──────────────────┼──────────────────┐              │
│         │                  │                  │              │
│  ┌──────▼───────┐  ┌──────▼───────┐  ┌──────▼───────┐      │
│  │   Database   │  │  Encryption  │  │   Provider   │      │
│  │   Manager    │  │   Manager    │  │   Manager    │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                  │                  │              │
│  ┌──────▼───────┐  ┌──────▼───────┐  ┌──────▼───────┐      │
│  │   SQLite     │  │  OS Keychain │  │  API Clients │      │
│  │  (better-    │  │   (keytar)   │  │  (OpenAI,    │      │
│  │   sqlite3)   │  │              │  │  Anthropic)  │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
```

## Components and Interfaces

### 1. Database Manager (`packages/electron/database/DatabaseManager.js`)

Manages SQLite database operations, schema, and migrations.

```javascript
class DatabaseManager {
  constructor(dbPath)
  
  // Initialization
  initialize(): Promise<void>
  runMigrations(): Promise<void>
  
  // Conversation operations
  createConversation(id, title, provider): void
  getConversations(limit, offset): Array<Conversation>
  getConversation(id): Conversation
  updateConversationTitle(id, title): void
  deleteConversation(id): void
  
  // Message operations
  insertMessage(messageId, conversationId, nonce, ciphertext, metadata): void
  getMessages(conversationId, limit, offset): Array<EncryptedMessage>
  deleteMessage(messageId): void
  
  // Maintenance
  vacuum(): void
  backup(destinationPath): Promise<void>
  getStats(): DatabaseStats
  
  // Cleanup
  close(): void
  destroy(): Promise<void>
}
```

### 2. Encryption Manager (`packages/electron/database/EncryptionManager.js`)

Handles all encryption/decryption operations and key management.

```javascript
class EncryptionManager {
  constructor()
  
  // Initialization
  initialize(): Promise<void>
  
  // Key management
  getOrCreateMasterKey(): Promise<Buffer>
  regenerateMasterKey(): Promise<Buffer>
  deleteMasterKey(): Promise<void>
  
  // Encryption operations
  encrypt(plaintext, associatedData?): { nonce: Buffer, ciphertext: Buffer }
  decrypt(nonce, ciphertext, associatedData?): string
  
  // Batch operations
  encryptBatch(plaintexts): Array<EncryptedData>
  decryptBatch(encryptedData): Array<string>
}
```

### 3. Chat Storage Service (`packages/electron/chat/ChatStorageService.js`)

High-level service that coordinates database and encryption operations.

```javascript
class ChatStorageService {
  constructor(databaseManager, encryptionManager)
  
  // Initialization
  initialize(): Promise<void>
  
  // Conversation management
  createConversation(title, provider): Promise<string>
  getConversations(limit, offset): Promise<Array<Conversation>>
  deleteConversation(conversationId): Promise<void>
  updateConversationTitle(conversationId, title): Promise<void>
  
  // Message management
  saveMessage(conversationId, message): Promise<string>
  getMessages(conversationId, limit, offset): Promise<Array<Message>>
  
  // Export/Import
  exportConversation(conversationId, format): Promise<ExportData>
  exportAllData(format): Promise<ExportData>
  
  // Maintenance
  compactDatabase(): Promise<void>
  getStorageStats(): Promise<StorageStats>
  
  // Cleanup
  deleteAllData(): Promise<void>
}
```

### 4. Provider Manager (`packages/electron/chat/ProviderManager.js`)

Manages AI provider selection and API calls using configured keys.

```javascript
class ProviderManager {
  constructor()
  
  // Provider operations
  getAvailableProviders(): Promise<Array<Provider>>
  getProvider(providerId): Promise<Provider>
  
  // API calls
  sendMessage(providerId, messages, options): Promise<AIResponse>
  streamMessage(providerId, messages, options, onChunk): Promise<void>
  
  // Validation
  validateProvider(providerId): Promise<boolean>
  testConnection(providerId): Promise<boolean>
}
```

### 5. IPC Handlers (`packages/electron/ipc/chatHandlers.js`)

Exposes secure IPC methods to renderer process.

```javascript
// Conversation handlers
ipcMain.handle('chat:createConversation', async (event, title, provider) => {})
ipcMain.handle('chat:getConversations', async (event, limit, offset) => {})
ipcMain.handle('chat:deleteConversation', async (event, conversationId) => {})
ipcMain.handle('chat:updateTitle', async (event, conversationId, title) => {})

// Message handlers
ipcMain.handle('chat:sendMessage', async (event, conversationId, message) => {})
ipcMain.handle('chat:getMessages', async (event, conversationId, limit, offset) => {})

// Provider handlers
ipcMain.handle('chat:getProviders', async (event) => {})
ipcMain.handle('chat:validateProvider', async (event, providerId) => {})

// Export/Maintenance handlers
ipcMain.handle('chat:exportConversation', async (event, conversationId, format) => {})
ipcMain.handle('chat:compactDatabase', async (event) => {})
ipcMain.handle('chat:deleteAllData', async (event) => {})
```

### 6. Frontend Service (`packages/frontend/lib/chatService.ts`)

TypeScript service for renderer to interact with IPC.

```typescript
class ChatService {
  // Conversations
  createConversation(title: string, provider: string): Promise<string>
  getConversations(limit?: number, offset?: number): Promise<Conversation[]>
  deleteConversation(conversationId: string): Promise<void>
  updateConversationTitle(conversationId: string, title: string): Promise<void>
  
  // Messages
  sendMessage(conversationId: string, message: Message): Promise<AIResponse>
  getMessages(conversationId: string, limit?: number, offset?: number): Promise<Message[]>
  
  // Providers
  getAvailableProviders(): Promise<Provider[]>
  validateProvider(providerId: string): Promise<boolean>
  
  // Maintenance
  exportConversation(conversationId: string, format: 'json' | 'encrypted'): Promise<Blob>
  compactDatabase(): Promise<void>
  deleteAllData(): Promise<void>
}
```

## Data Models

### Database Schema

```sql
-- Schema version tracking
CREATE TABLE IF NOT EXISTS schema_version (
  version INTEGER PRIMARY KEY,
  applied_at INTEGER NOT NULL
);

-- Conversations table
CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  provider TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  message_count INTEGER DEFAULT 0
);

CREATE INDEX idx_conversations_updated ON conversations(updated_at DESC);

-- Messages table
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL,
  role TEXT NOT NULL,
  nonce BLOB NOT NULL,
  ciphertext BLOB NOT NULL,
  created_at INTEGER NOT NULL,
  metadata_json TEXT,
  FOREIGN KEY(conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
);

CREATE INDEX idx_messages_conversation ON messages(conversation_id, created_at);

-- Settings table (for app-level config)
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
```

### TypeScript Interfaces

```typescript
interface Conversation {
  id: string
  title: string
  provider: string
  createdAt: number
  updatedAt: number
  messageCount: number
}

interface Message {
  id: string
  conversationId: string
  role: 'user' | 'assistant' | 'system'
  content: string
  createdAt: number
  metadata?: Record<string, any>
}

interface EncryptedMessage {
  id: string
  conversationId: string
  role: string
  nonce: Buffer
  ciphertext: Buffer
  createdAt: number
  metadataJson?: string
}

interface Provider {
  id: string
  name: string
  type: 'openai' | 'anthropic' | 'google'
  configured: boolean
  models: string[]
}

interface AIResponse {
  messageId: string
  content: string
  model: string
  usage?: {
    promptTokens: number
    completionTokens: number
    totalTokens: number
  }
}

interface StorageStats {
  conversationCount: number
  messageCount: number
  databaseSize: number
  lastCompacted?: number
}
```

## Error Handling

### Error Types

```typescript
enum ChatErrorType {
  DATABASE_ERROR = 'DATABASE_ERROR',
  ENCRYPTION_ERROR = 'ENCRYPTION_ERROR',
  PROVIDER_ERROR = 'PROVIDER_ERROR',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  NOT_FOUND = 'NOT_FOUND',
  PERMISSION_DENIED = 'PERMISSION_DENIED'
}

class ChatError extends Error {
  constructor(
    public type: ChatErrorType,
    message: string,
    public details?: any,
    public recoverable: boolean = true
  ) {
    super(message)
  }
}
```

### Error Recovery Strategies

1. **Database Errors**: Retry with exponential backoff, offer backup restore
2. **Encryption Errors**: Offer key regeneration with data loss warning
3. **Provider Errors**: Display error, allow retry, suggest key validation
4. **Validation Errors**: Show user-friendly message with correction hints
5. **Not Found Errors**: Refresh data, handle gracefully in UI

## Testing Strategy

### Unit Tests

1. **EncryptionManager**: Test encrypt/decrypt, key generation, batch operations
2. **DatabaseManager**: Test CRUD operations, migrations, vacuum
3. **ChatStorageService**: Test conversation/message management, export
4. **ProviderManager**: Test provider selection, API calls (mocked)

### Integration Tests

1. **End-to-end flow**: Create conversation → send message → retrieve → decrypt
2. **Migration tests**: Test schema upgrades from v1 to v2
3. **Error scenarios**: Test database corruption, missing keys, API failures
4. **Performance tests**: Test with 1000+ messages, measure encryption overhead

### Security Tests

1. **Encryption validation**: Verify ciphertext differs from plaintext
2. **Key isolation**: Verify renderer cannot access master key
3. **IPC security**: Test input validation, SQL injection prevention
4. **Data leakage**: Verify no plaintext in logs or error messages

## Performance Considerations

### Optimization Strategies

1. **Lazy Loading**: Load conversations on demand, paginate messages
2. **Batch Operations**: Encrypt/decrypt multiple messages in single operation
3. **Caching**: Cache decrypted messages in memory with LRU eviction
4. **Indexing**: Use SQLite indexes for fast conversation/message queries
5. **Virtual Scrolling**: Implement virtual scrolling for large message lists
6. **Background Operations**: Run VACUUM and backups in background

### Performance Targets

- Conversation list load: < 100ms for 100 conversations
- Message load: < 200ms for 50 messages
- Message send: < 50ms for encryption + storage
- Search: < 300ms for full-text search across 1000 messages

## Security Considerations

### Threat Model

1. **Attacker with file system access**: Cannot read messages (encrypted)
2. **Attacker with memory dump**: Master key in keychain, not in memory long-term
3. **Malicious renderer code**: Cannot access database or keys directly
4. **Network interception**: N/A - all local, no network for storage

### Security Measures

1. **Encryption**: XChaCha20-Poly1305 AEAD with unique nonces
2. **Key Storage**: OS keychain (Keychain/Credential Manager/Secret Service)
3. **IPC Isolation**: Minimal API surface, input validation
4. **No Logging**: Never log plaintext or keys
5. **Secure Deletion**: Overwrite database file on deletion

## Migration Strategy

### Schema Versioning

```javascript
const MIGRATIONS = [
  {
    version: 1,
    up: (db) => {
      // Initial schema
      db.exec(/* CREATE TABLES */)
    }
  },
  {
    version: 2,
    up: (db) => {
      // Add metadata_json column
      db.exec('ALTER TABLE messages ADD COLUMN metadata_json TEXT')
    }
  }
]
```

### Migration Process

1. Check current schema version
2. Backup database before migration
3. Run migrations sequentially
4. Update schema_version table
5. Verify integrity after migration
6. Rollback on failure

## Deployment Considerations

### Dependencies

- `better-sqlite3`: Fast synchronous SQLite
- `keytar`: OS keychain access
- `libsodium-wrappers`: Encryption primitives
- `uuid`: Generate unique IDs

### Platform-Specific Notes

- **macOS**: Keychain access requires entitlements
- **Windows**: Credential Manager works out of the box
- **Linux**: Requires libsecret-1-dev for Secret Service

### Database Location

- **macOS**: `~/Library/Application Support/Julie/chat.db`
- **Windows**: `%APPDATA%/Julie/chat.db`
- **Linux**: `~/.config/Julie/chat.db`
