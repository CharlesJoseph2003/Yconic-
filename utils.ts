import { Task, UserConfig } from './types';

// Generate unique IDs
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// Validate and sanitize user input
export function sanitizeInput(input: string): string {
  return input.trim().replace(/[<>]/g, '');
}

// Format dates consistently
export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

// Create default user configuration
export function createDefaultUserConfig(id: string, name: string): UserConfig {
  return {
    id,
    name,
    preferences: {
      theme: 'system',
      language: 'en',
      notifications: true,
    },
  };
}

// Task utilities
export function createTask(type: Task['type'], content: string): Omit<Task, 'id'> {
  return {
    type,
    content: sanitizeInput(content),
    status: 'pending',
    createdAt: new Date(),
  };
}

// Logging utility
export function log(level: 'info' | 'warn' | 'error', message: string, data?: any): void {
  const timestamp = new Date().toISOString();
  const logMessage = `[${timestamp}] ${level.toUpperCase()}: ${message}`;
  
  if (data) {
    console[level](logMessage, data);
  } else {
    console[level](logMessage);
  }
}
