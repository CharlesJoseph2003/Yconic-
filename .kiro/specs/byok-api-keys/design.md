# Design Document: Bring Your Own API Keys (BYOK)

## Overview

This design implements a secure API key management system that allows users to store and use their own API keys for various AI service providers. The system leverages Electron's secure storage capabilities and implements a layered architecture to ensure keys are protected throughout their lifecycle.

The implementation follows a three-tier architecture:
1. **Frontend (React/Next.js)**: Settings UI for key management
2. **Main Process (Electron)**: Secure storage interface and IPC handlers
3. **Backend Process**: API key usage and provider integration

## Architecture

### High-Level Architecture

```mermaid
graph TB
    UI[Settings UI Component]
    IPC[IPC Bridge - Preload]
    Main[Main Process - Electron]
    Storage[OS Secure Storage]
    Backend[Backend Process]
    Providers[AI Providers APIs]
    
    UI -->|User Input| IPC
    IPC -->|Encrypted IPC| Main
    Main -->|Encrypt/Decrypt| Storage
    Main -->|Forward Request| Backend
    Backend -->|API Calls| Providers
    
    style Storage fill:#90EE90
    style Main fill:#FFB6C1
    style Backend fill:#87CEEB
```

### Component Interaction Flow

```mermaid
sequenceDiagram
    participant User
    participant UI
    participant Preload
    participant Main
    participant SecureStorage
    participant Backend
    participant AIProvider
    
    User->>UI: Enter API Key
    UI->>UI: Validate Format
    UI->>Preload: saveApiKey(provider, key)
    Preload->>Main: IPC: set-api-key
    Main->>Main: Encrypt Key
    Main->>SecureStorage: Store Encrypted Key
    SecureStorage-->>Main: Success
    Main->>Backend: Notify Key Available
    Main-->>Preload: Success Response
    Preload-->>UI: Confirmation
    UI-->>User: Display Success
    
    Note over User,AIProvider: Later: Using the API Key
    
    User->>UI: Make AI Request
    UI->>Preload: sendRequest(prompt)
    Preload->>Backend: IPC: ai-request
    Backend->>Main: Request API Key
    Main->>SecureStorage: Retrieve Key
    SecureStorage-->>Main: Encrypted Key
    Main->>Main: Decrypt Key
    Main-->>Backend: Decrypted Key
    Backend->>AIProvider: API Call with Key
    AIProvider-->>Backend: Response
    Backend-->>Preload: AI Response
    Preload-->>UI: Display Response
```

## Components and Interfaces

### 1. Frontend Components

#### APIKeysSettings Component
Location: `packages/frontend/components/settings/APIKeysSettings.tsx`

```typescript
interface APIKeyProvider {
  id: string;
  name: string;
  icon: string;
  keyPattern: RegExp;
  keyPrefix: string;
  docsUrl: string;
  testEndpoint?: string;
}

interface APIKeyStatus {
  provider: string;
  isConfigured: boolean;
  isValid: boolean;
  lastTested?: Date;
  maskedKey?: string;
}

interface APIKeysSettingsProps {
  onKeySaved?: (provider: string) => void;
  onKeyDeleted?: (provider: string) => void;
}
```

Key Features:
- Provider selection dropdown
- Secure input field with show/hide toggle
- Real-time format validation
- Test connection button
- Masked key display for configured providers
- Delete confirmation dialog

#### APIKeyInput Component
Location: `packages/frontend/components/settings/APIKeyInput.tsx`

```typescript
interface APIKeyInputProps {
  provider: APIKeyProvider;
  value: string;
  onChange: (value: string) => void;
  onTest: () => Promise<void>;
  onSave: () => Promise<void>;
  isValid: boolean;
  isTesting: boolean;
}
```

### 2. Electron Main Process

#### Secure Storage Manager
Location: `packages/electron/secureStorage.js`

```javascript
class SecureStorageManager {
  constructor() {
    this.keyPrefix = 'ai-assistant-api-key-';
  }

  async setKey(provider, key) {
    // Validate inputs
    // Encrypt using safeStorage
    // Store in OS keychain
  }

  async getKey(provider) {
    // Retrieve from OS keychain
    // Decrypt using safeStorage
    // Return key or null
  }

  async deleteKey(provider) {
    // Remove from OS keychain
  }

  async listProviders() {
    // Return list of configured providers
  }

  maskKey(key) {
    // Return masked version: "sk-...xyz123"
  }
}
```

#### IPC Handlers
Location: `packages/electron/main.js` (additions)

```javascript
// API Key Management Handlers
ipcMain.handle('api-key-set', async (event, { provider, key }) => {
  try {
    await secureStorage.setKey(provider, key);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('api-key-get', async (event, { provider }) => {
  try {
    const key = await secureStorage.getKey(provider);
    return { success: true, key };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('api-key-delete', async (event, { provider }) => {
  try {
    await secureStorage.deleteKey(provider);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('api-key-list', async (event) => {
  try {
    const providers = await secureStorage.listProviders();
    return { success: true, providers };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('api-key-test', async (event, { provider, key }) => {
  // Forward to backend for testing
  return backendProcess.testApiKey(provider, key);
});
```

#### Preload Script Updates
Location: `packages/electron/preload.js`

```javascript
contextBridge.exposeInMainWorld('electronAPI', {
  // ... existing APIs ...
  
  apiKeys: {
    set: (provider, key) => ipcRenderer.invoke('api-key-set', { provider, key }),
    get: (provider) => ipcRenderer.invoke('api-key-get', { provider }),
    delete: (provider) => ipcRenderer.invoke('api-key-delete', { provider }),
    list: () => ipcRenderer.invoke('api-key-list'),
    test: (provider, key) => ipcRenderer.invoke('api-key-test', { provider, key }),
  },
});
```

### 3. Backend Process

#### API Key Service
Location: `packages/backend/src/services/apiKeyService.ts`

```typescript
interface APIKeyValidationResult {
  isValid: boolean;
  error?: string;
  accountInfo?: {
    email?: string;
    organization?: string;
    credits?: number;
  };
}

class APIKeyService {
  private keyCache: Map<string, { key: string; timestamp: number }>;
  private cacheTimeout: number = 5 * 60 * 1000; // 5 minutes

  async validateKey(provider: string, key: string): Promise<APIKeyValidationResult> {
    // Provider-specific validation logic
  }

  async testConnection(provider: string, key: string): Promise<APIKeyValidationResult> {
    // Make test API call to provider
  }

  async getKey(provider: string): Promise<string | null> {
    // Check cache first
    // Request from main process if not cached
  }

  clearCache(provider?: string): void {
    // Clear cached keys
  }
}
```

#### Provider Implementations
Location: `packages/backend/src/providers/`

Each provider will have its own implementation:

```typescript
interface AIProvider {
  name: string;
  validateKeyFormat(key: string): boolean;
  testConnection(key: string): Promise<APIKeyValidationResult>;
  makeRequest(key: string, prompt: string, options?: any): Promise<any>;
}

// OpenAI Provider
class OpenAIProvider implements AIProvider {
  name = 'openai';
  
  validateKeyFormat(key: string): boolean {
    return /^sk-[A-Za-z0-9]{48}$/.test(key);
  }
  
  async testConnection(key: string): Promise<APIKeyValidationResult> {
    // Call OpenAI API to verify key
  }
  
  async makeRequest(key: string, prompt: string, options?: any): Promise<any> {
    // Make actual API request
  }
}

// Anthropic Provider
class AnthropicProvider implements AIProvider {
  name = 'anthropic';
  
  validateKeyFormat(key: string): boolean {
    return /^sk-ant-[A-Za-z0-9-]{95}$/.test(key);
  }
  
  async testConnection(key: string): Promise<APIKeyValidationResult> {
    // Call Anthropic API to verify key
  }
  
  async makeRequest(key: string, prompt: string, options?: any): Promise<any> {
    // Make actual API request
  }
}
```

## Data Models

### API Key Configuration

```typescript
interface APIKeyConfig {
  provider: string;
  maskedKey: string;
  isActive: boolean;
  createdAt: Date;
  lastUsed?: Date;
  lastTested?: Date;
  testResult?: {
    success: boolean;
    message?: string;
    accountInfo?: any;
  };
}
```

### Provider Configuration

```typescript
interface ProviderConfig {
  id: string;
  name: string;
  displayName: string;
  icon: string;
  keyPattern: RegExp;
  keyPrefix: string;
  docsUrl: string;
  apiBaseUrl: string;
  testEndpoint: string;
  isEnabled: boolean;
}
```

### Supported Providers (Initial)

```typescript
const SUPPORTED_PROVIDERS: ProviderConfig[] = [
  {
    id: 'openai',
    name: 'OpenAI',
    displayName: 'OpenAI (GPT-4, GPT-3.5)',
    icon: '/icons/openai.svg',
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
    icon: '/icons/anthropic.svg',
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
    icon: '/icons/google.svg',
    keyPattern: /^AIza[A-Za-z0-9_-]{35}$/,
    keyPrefix: 'AIza',
    docsUrl: 'https://makersuite.google.com/app/apikey',
    apiBaseUrl: 'https://generativelanguage.googleapis.com',
    testEndpoint: '/v1/models',
    isEnabled: true,
  },
];
```

## Error Handling

### Error Types

```typescript
enum APIKeyErrorType {
  INVALID_FORMAT = 'INVALID_FORMAT',
  STORAGE_UNAVAILABLE = 'STORAGE_UNAVAILABLE',
  ENCRYPTION_FAILED = 'ENCRYPTION_FAILED',
  DECRYPTION_FAILED = 'DECRYPTION_FAILED',
  KEY_NOT_FOUND = 'KEY_NOT_FOUND',
  VALIDATION_FAILED = 'VALIDATION_FAILED',
  NETWORK_ERROR = 'NETWORK_ERROR',
  UNAUTHORIZED = 'UNAUTHORIZED',
  RATE_LIMITED = 'RATE_LIMITED',
  INSUFFICIENT_CREDITS = 'INSUFFICIENT_CREDITS',
}

class APIKeyError extends Error {
  constructor(
    public type: APIKeyErrorType,
    message: string,
    public details?: any
  ) {
    super(message);
    this.name = 'APIKeyError';
  }
}
```

### Error Handling Strategy

1. **Format Validation Errors**: Display inline in the UI with helpful hints
2. **Storage Errors**: Show modal with instructions to check OS permissions
3. **Network Errors**: Retry with exponential backoff, show status
4. **Authentication Errors**: Prompt user to verify/update key
5. **Rate Limit Errors**: Display wait time and suggest checking provider dashboard
6. **Credit Errors**: Show link to provider billing page

## Testing Strategy

### Unit Tests

1. **Secure Storage Manager**
   - Test encryption/decryption
   - Test key storage and retrieval
   - Test error handling for unavailable storage

2. **API Key Validation**
   - Test format validation for each provider
   - Test validation with valid/invalid keys
   - Test edge cases (empty, malformed, etc.)

3. **Provider Implementations**
   - Mock API responses
   - Test successful connections
   - Test various error scenarios

### Integration Tests

1. **IPC Communication**
   - Test key save flow from UI to storage
   - Test key retrieval flow
   - Test error propagation

2. **End-to-End Key Management**
   - Add key through UI
   - Verify storage
   - Test connection
   - Use key for API call
   - Delete key

### Security Tests

1. **Key Protection**
   - Verify keys are encrypted at rest
   - Verify keys are not logged
   - Verify keys are cleared from memory
   - Test IPC message encryption

2. **Access Control**
   - Verify only authorized processes can access keys
   - Test that renderer process cannot directly access storage

## Security Considerations

### Encryption at Rest
- Use Electron's `safeStorage` API which leverages:
  - macOS: Keychain
  - Windows: Credential Manager (DPAPI)
  - Linux: Secret Service API (libsecret)

### Encryption in Transit
- IPC messages containing keys use contextIsolation
- Keys are only transmitted when absolutely necessary
- Keys are cleared from memory after use

### Key Lifecycle
1. **Input**: Validated before storage
2. **Storage**: Encrypted immediately
3. **Retrieval**: Decrypted just-in-time
4. **Usage**: Sent directly to provider API
5. **Cleanup**: Cleared from memory after use

### Logging and Debugging
- Never log full API keys
- Use masked versions in logs (e.g., "sk-...xyz123")
- Sanitize error messages to remove sensitive data

### Best Practices
- Implement key rotation reminders
- Provide option to clear all keys on logout
- Warn users before uninstalling about stored keys
- Use secure random for any key-related operations

## Performance Considerations

### Caching Strategy
- Cache decrypted keys in backend process for 5 minutes
- Clear cache on key update or deletion
- Implement LRU cache for multiple providers

### Lazy Loading
- Only decrypt keys when needed for API calls
- Don't load all keys on app startup
- Load provider configurations on-demand

### Optimization
- Batch key validation requests
- Implement request queuing for rate-limited providers
- Use connection pooling for API requests

## Migration and Compatibility

### Initial Setup
- First-time users see onboarding wizard
- Provide clear instructions for obtaining keys
- Link to provider documentation

### Future Enhancements
- Support for multiple keys per provider (team accounts)
- Key sharing within organization (encrypted)
- Usage analytics per key
- Cost tracking and alerts
- Automatic key rotation
- Support for OAuth-based authentication
