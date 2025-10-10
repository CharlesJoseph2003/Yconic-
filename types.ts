import { z } from 'zod';

// User configuration schema
export const UserConfigSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email().optional(),
  preferences: z.object({
    theme: z.enum(['light', 'dark', 'system']).default('system'),
    language: z.string().default('en'),
    notifications: z.boolean().default(true),
  }),
  apiKeys: z.record(z.string(), z.string()).optional(),
});

export type UserConfig = z.infer<typeof UserConfigSchema>;

// API Key configuration
export const ApiKeyConfigSchema = z.object({
  service: z.string(),
  key: z.string(),
  isActive: z.boolean().default(true),
  createdAt: z.date(),
  lastUsed: z.date().optional(),
});

export type ApiKeyConfig = z.infer<typeof ApiKeyConfigSchema>;

// Agent task types
export const TaskSchema = z.object({
  id: z.string(),
  type: z.enum(['text', 'voice', 'action']),
  content: z.string(),
  status: z.enum(['pending', 'processing', 'completed', 'failed']),
  createdAt: z.date(),
  completedAt: z.date().optional(),
  result: z.any().optional(),
  error: z.string().optional(),
});

export type Task = z.infer<typeof TaskSchema>;

// Microservice connector types
export const ServiceConnectorSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(['google', 'stripe', 'custom']),
  isEnabled: z.boolean().default(false),
  config: z.record(z.string(), z.any()),
});

export type ServiceConnector = z.infer<typeof ServiceConnectorSchema>;

// Application state
export interface AppState {
  user: UserConfig | null;
  tasks: Task[];
  connectors: ServiceConnector[];
  isLoading: boolean;
  error: string | null;
}
