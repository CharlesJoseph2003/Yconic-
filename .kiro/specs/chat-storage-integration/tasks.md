# Implementation Plan: Chat Storage Integration with API Keys

- [x] 1. Set up project dependencies and structure
  - Install required packages (better-sqlite3, keytar, libsodium-wrappers, uuid)
  - Create directory structure for database, encryption, and chat modules
  - Set up TypeScript interfaces and types
  - _Requirements: 2.1, 3.1_

- [x] 2. Implement Encryption Manager
  - [x] 2.1 Create EncryptionManager class with initialization
    - Implement libsodium initialization
    - Create class structure with constructor
    - _Requirements: 3.1, 3.2, 4.1_

  - [x] 2.2 Implement master key management
    - Create getOrCreateMasterKey() method using keytar
    - Implement key generation with crypto.randomBytes
    - Store key in OS keychain with proper service/account names
    - _Requirements: 3.1, 3.2, 3.3_

  - [x] 2.3 Implement encryption methods
    - Create encrypt() method using XChaCha20-Poly1305
    - Generate unique nonces for each encryption
    - Return nonce and ciphertext as Buffers
    - _Requirements: 4.1, 4.2, 4.3_

  - [x] 2.4 Implement decryption methods
    - Create decrypt() method with nonce and ciphertext
    - Handle decryption errors gracefully
    - Return plaintext as string
    - _Requirements: 4.4, 4.5_

  - [x] 2.5 Add batch encryption/decryption
    - Implement encryptBatch() for multiple messages
    - Implement decryptBatch() for efficient bulk operations
    - _Requirements: 11.5_

  - [x] 2.6 Implement key lifecycle methods
    - Create regenerateMasterKey() with data loss warning
    - Create deleteMasterKey() for cleanup
    - _Requirements: 3.4, 9.3_

- [x] 3. Implement Database Manager
  - [x] 3.1 Create DatabaseManager class and initialization
    - Set up better-sqlite3 connection
    - Configure database path based on platform
    - Apply PRAGMAs (WAL, foreign_keys, synchronous, cache_size)
    - _Requirements: 2.1, 2.2, 2.5_

  - [x] 3.2 Implement schema creation
    - Create schema_version table
    - Create conversations table with indexes
    - Create messages table with foreign keys and indexes
    - Create settings table
    - _Requirements: 2.3_

  - [x] 3.3 Implement conversation CRUD operations
    - Create createConversation() method
    - Create getConversations() with pagination
    - Create getConversation() by ID
    - Create updateConversationTitle() method
    - Create deleteConversation() with cascade
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

  - [x] 3.4 Implement message CRUD operations
    - Create insertMessage() for encrypted data
    - Create getMessages() with pagination
    - Create deleteMessage() method
    - _Requirements: 4.3, 5.4_

  - [x] 3.5 Implement migration system
    - Create runMigrations() method
    - Define migration array with version and up functions
    - Check current schema version
    - Run pending migrations sequentially
    - _Requirements: 12.1, 12.2, 12.3_

  - [x] 3.6 Add maintenance operations
    - Implement vacuum() for database compaction
    - Implement backup() to copy database file
    - Implement getStats() for storage statistics
    - _Requirements: 8.2, 11.4_

  - [x] 3.7 Implement cleanup methods
    - Create close() to properly close database
    - Create destroy() to delete database file and secure overwrite
    - _Requirements: 9.2, 9.3, 9.4_

- [x] 4. Implement Chat Storage Service
  - [x] 4.1 Create ChatStorageService class
    - Initialize with DatabaseManager and EncryptionManager
    - Create initialize() method to set up both managers
    - _Requirements: 2.1, 3.1_

  - [x] 4.2 Implement conversation management
    - Create createConversation() with title and provider
    - Create getConversations() that returns decrypted data
    - Create deleteConversation() with confirmation
    - Create updateConversationTitle() method
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

  - [x] 4.3 Implement message management
    - Create saveMessage() that encrypts before storing
    - Create getMessages() that decrypts after retrieval
    - Handle encryption/decryption errors gracefully
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [x] 4.4 Implement export functionality
    - Create exportConversation() for single conversation
    - Create exportAllData() for full export
    - Support both encrypted (DB copy) and plaintext (JSON) formats
    - Add security warnings for plaintext export
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

  - [x] 4.5 Add maintenance operations
    - Create compactDatabase() wrapper
    - Create getStorageStats() for UI display
    - _Requirements: 11.4_

  - [x] 4.6 Implement data deletion
    - Create deleteAllData() method
    - Delete database file
    - Remove master key from keychain
    - Attempt secure overwrite
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

- [x] 5. Implement Provider Manager
  - [x] 5.1 Create ProviderManager class
    - Set up provider registry
    - Initialize API clients for each provider
    - _Requirements: 1.1, 7.1_

  - [x] 5.2 Implement provider discovery
    - Create getAvailableProviders() that checks configured API keys
    - Create getProvider() to get specific provider details
    - _Requirements: 1.2, 1.3, 7.1_

  - [x] 5.3 Implement API call methods
    - Create sendMessage() for synchronous calls
    - Create streamMessage() for streaming responses
    - Use configured API keys from keychain
    - _Requirements: 1.4, 7.3_

  - [x] 5.4 Add provider validation
    - Create validateProvider() to check API key validity
    - Create testConnection() to verify provider is accessible
    - _Requirements: 1.5, 7.5_

- [x] 6. Implement IPC handlers
  - [x] 6.1 Create conversation IPC handlers
    - Implement chat:createConversation handler
    - Implement chat:getConversations handler
    - Implement chat:deleteConversation handler
    - Implement chat:updateTitle handler
    - Add input validation for all handlers
    - _Requirements: 6.1, 6.2, 6.3_

  - [x] 6.2 Create message IPC handlers
    - Implement chat:sendMessage handler
    - Implement chat:getMessages handler
    - Handle streaming responses if needed
    - _Requirements: 6.1, 6.2, 6.5_

  - [x] 6.3 Create provider IPC handlers
    - Implement chat:getProviders handler
    - Implement chat:validateProvider handler
    - _Requirements: 6.5, 7.1_

  - [x] 6.4 Create maintenance IPC handlers
    - Implement chat:exportConversation handler
    - Implement chat:compactDatabase handler
    - Implement chat:deleteAllData handler
    - _Requirements: 6.5, 8.1, 9.1_

  - [x] 6.5 Add error handling to all IPC handlers
    - Wrap all handlers in try-catch
    - Return structured errors without exposing internals
    - Log errors securely
    - _Requirements: 6.4, 10.1, 10.5_

- [x] 7. Implement frontend chat service
  - [x] 7.1 Create ChatService TypeScript class
    - Define all method signatures
    - Set up IPC communication via window.electronAPI
    - _Requirements: 6.1_

  - [x] 7.2 Implement conversation methods
    - Create createConversation() method
    - Create getConversations() method
    - Create deleteConversation() method
    - Create updateConversationTitle() method
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

  - [x] 7.3 Implement message methods
    - Create sendMessage() method
    - Create getMessages() method
    - Handle loading states and errors
    - _Requirements: 4.1, 5.4_

  - [x] 7.4 Implement provider methods
    - Create getAvailableProviders() method
    - Create validateProvider() method
    - _Requirements: 7.1, 7.5_

  - [x] 7.5 Add maintenance methods
    - Create exportConversation() method
    - Create compactDatabase() method
    - Create deleteAllData() method
    - _Requirements: 8.1, 9.1, 11.4_

- [ ] 8. Update ChatInterface component
  - [ ] 8.1 Add conversation state management
    - Add current conversation state
    - Add conversation list state
    - Add provider selection state
    - _Requirements: 5.1, 7.1_

  - [ ] 8.2 Implement conversation creation
    - Add "New Conversation" button
    - Show provider selection dialog
    - Call ChatService.createConversation()
    - _Requirements: 5.1, 7.2_

  - [ ] 8.3 Implement message sending with storage
    - Update handleSendMessage to use ChatService
    - Save messages to database
    - Handle API calls through ProviderManager
    - Display AI responses
    - _Requirements: 1.4, 4.1, 7.3_

  - [ ] 8.4 Implement message loading
    - Load messages when conversation is selected
    - Implement pagination for large conversations
    - Add loading states
    - _Requirements: 5.4, 11.1_

  - [ ] 8.5 Add error handling UI
    - Display API key configuration prompt if no keys
    - Show error messages for failed operations
    - Add retry buttons for recoverable errors
    - _Requirements: 1.2, 1.5, 10.1, 10.3_

  - [ ] 8.6 Implement provider switching
    - Add provider selector in conversation
    - Show warning when switching providers
    - Update conversation provider preference
    - _Requirements: 7.2, 7.3, 7.4_

- [ ] 9. Create conversation sidebar component
  - [ ] 9.1 Create ConversationList component
    - Display list of conversations
    - Show conversation titles and timestamps
    - Highlight active conversation
    - _Requirements: 5.3_

  - [ ] 9.2 Implement conversation selection
    - Handle click to switch conversations
    - Load messages for selected conversation
    - Update URL/state
    - _Requirements: 5.4_

  - [ ] 9.3 Add conversation actions
    - Add delete button with confirmation
    - Add rename/edit title functionality
    - Add export conversation option
    - _Requirements: 5.5, 8.1_

  - [ ] 9.4 Implement search and filtering
    - Add search input for conversations
    - Filter conversations by title
    - Show empty state when no results
    - _Requirements: 11.3_

- [ ] 10. Implement settings UI for chat storage
  - [ ] 10.1 Add storage settings section
    - Display storage statistics (conversation count, message count, DB size)
    - Add "Compact Database" button
    - Show last compacted timestamp
    - _Requirements: 11.4_

  - [ ] 10.2 Add export/backup UI
    - Add "Export All Conversations" button
    - Show format selection (encrypted/plaintext)
    - Display security warning for plaintext
    - Handle file save dialog
    - _Requirements: 8.1, 8.2, 8.3, 8.5_

  - [ ] 10.3 Add data deletion UI
    - Add "Delete All Chat Data" button
    - Show confirmation dialog with warnings
    - Explain irreversibility
    - Handle deletion and app restart
    - _Requirements: 9.1, 9.2, 9.5_

- [ ] 11. Implement error handling and recovery
  - [ ] 11.1 Add database error handling
    - Catch and log database errors
    - Display user-friendly error messages
    - Offer backup restore on corruption
    - _Requirements: 10.1, 10.4_

  - [ ] 11.2 Add encryption error handling
    - Catch decryption failures
    - Offer key regeneration option
    - Warn about data loss
    - _Requirements: 10.2, 10.5_

  - [ ] 11.3 Add API error handling
    - Catch API call failures
    - Display error messages
    - Add retry functionality
    - Suggest key validation
    - _Requirements: 1.5, 10.3_

  - [ ] 11.4 Implement error logging
    - Log errors securely (no sensitive data)
    - Create error log file
    - Add log export for debugging
    - _Requirements: 10.5_

- [ ] 12. Add performance optimizations
  - [ ] 12.1 Implement message pagination
    - Load messages in chunks (50 at a time)
    - Add "Load More" button
    - Implement infinite scroll
    - _Requirements: 11.1_

  - [ ] 12.2 Add virtual scrolling
    - Implement virtual list for large conversations
    - Render only visible messages
    - Maintain scroll position
    - _Requirements: 11.2_

  - [ ] 12.3 Implement caching
    - Cache decrypted messages in memory
    - Use LRU eviction policy
    - Clear cache on conversation switch
    - _Requirements: 11.5_

  - [ ] 12.4 Optimize database queries
    - Use prepared statements
    - Batch operations where possible
    - Add indexes for common queries
    - _Requirements: 11.3_

- [ ] 13. Write tests
  - [ ]* 13.1 Write EncryptionManager tests
    - Test key generation and storage
    - Test encrypt/decrypt operations
    - Test batch operations
    - Test error handling
    - _Requirements: All encryption requirements_

  - [ ]* 13.2 Write DatabaseManager tests
    - Test CRUD operations
    - Test migrations
    - Test vacuum and backup
    - Test cascade deletes
    - _Requirements: All database requirements_

  - [ ]* 13.3 Write ChatStorageService tests
    - Test conversation management
    - Test message encryption/storage
    - Test export functionality
    - Test data deletion
    - _Requirements: All storage requirements_

  - [ ]* 13.4 Write integration tests
    - Test end-to-end conversation flow
    - Test migration from v1 to v2
    - Test error recovery scenarios
    - Test performance with large datasets
    - _Requirements: All requirements_

- [ ] 14. Create documentation
  - [ ]* 14.1 Write README for chat storage
    - Document architecture
    - Explain encryption approach
    - List security guarantees
    - Provide usage examples
    - _Requirements: All requirements_

  - [ ]* 14.2 Create migration guide
    - Document how to migrate existing data
    - Explain schema versioning
    - Provide rollback instructions
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5_

  - [ ]* 14.3 Write security audit guide
    - Document how to verify no network calls
    - Explain how to audit encryption
    - Provide testing checklist
    - _Requirements: All security requirements_

- [ ] 15. Integration and testing
  - [ ] 15.1 Integrate all components
    - Wire up IPC handlers in main process
    - Connect ChatService to components
    - Test full conversation flow
    - _Requirements: All requirements_

  - [ ] 15.2 Test on all platforms
    - Test on macOS (Keychain)
    - Test on Windows (Credential Manager)
    - Test on Linux (Secret Service)
    - _Requirements: 3.2, 3.3_

  - [ ] 15.3 Performance testing
    - Test with 100+ conversations
    - Test with 1000+ messages
    - Measure encryption overhead
    - Optimize bottlenecks
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

  - [ ] 15.4 Security testing
    - Verify encryption works correctly
    - Test IPC input validation
    - Verify no plaintext in logs
    - Test secure deletion
    - _Requirements: All security requirements_

  - [ ] 15.5 User acceptance testing
    - Test complete user workflows
    - Verify error messages are clear
    - Test export/import functionality
    - Verify data deletion works
    - _Requirements: All requirements_
