// Application constants
export const APP_NAME = 'AI Assistant';
export const APP_VERSION = '1.0.0';

// IPC channel names
export const IPC_CHANNELS = {
  // User management
  GET_USER_CONFIG: 'get-user-config',
  SET_USER_CONFIG: 'set-user-config',
  
  // API key management
  GET_API_KEYS: 'get-api-keys',
  SET_API_KEY: 'set-api-key',
  DELETE_API_KEY: 'delete-api-key',
  
  // Task management
  CREATE_TASK: 'create-task',
  GET_TASKS: 'get-tasks',
  UPDATE_TASK: 'update-task',
  DELETE_TASK: 'delete-task',
  
  // Service connectors
  GET_CONNECTORS: 'get-connectors',
  ENABLE_CONNECTOR: 'enable-connector',
  DISABLE_CONNECTOR: 'disable-connector',
  
  // Agent communication
  AGENT_REQUEST: 'agent-request',
  AGENT_RESPONSE: 'agent-response',
  AGENT_STATUS: 'agent-status',
} as const;

// Supported services
export const SUPPORTED_SERVICES = {
  GOOGLE: 'google',
  STRIPE: 'stripe',
  OPENAI: 'openai',
  ANTHROPIC: 'anthropic',
  CUSTOM: 'custom',
} as const;

// Default configuration
export const DEFAULT_CONFIG = {
  theme: 'system',
  language: 'en',
  notifications: true,
} as const;
