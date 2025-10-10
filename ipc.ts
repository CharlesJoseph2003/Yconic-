import { z } from 'zod';
import { Task, UserConfig, ApiKeyConfig, ServiceConnector } from './types';

// Base IPC message structure
export const IPCMessageSchema = z.object({
  id: z.string(),
  channel: z.string(),
  payload: z.any(),
  timestamp: z.date(),
});

export type IPCMessage = z.infer<typeof IPCMessageSchema>;

// Request/Response types for each IPC channel
export interface IPCRequestMap {
  'get-user-config': void;
  'set-user-config': UserConfig;
  'get-api-keys': void;
  'set-api-key': { service: string; key: string };
  'delete-api-key': { service: string };
  'create-task': { type: Task['type']; content: string };
  'get-tasks': void;
  'update-task': { id: string; updates: Partial<Task> };
  'delete-task': { id: string };
  'get-connectors': void;
  'enable-connector': { id: string; config?: Record<string, any> };
  'disable-connector': { id: string };
  'agent-request': { task: Task };
}

export interface IPCResponseMap {
  'get-user-config': UserConfig | null;
  'set-user-config': UserConfig;
  'get-api-keys': ApiKeyConfig[];
  'set-api-key': { success: boolean; message?: string };
  'delete-api-key': { success: boolean; message?: string };
  'create-task': Task;
  'get-tasks': Task[];
  'update-task': Task;
  'delete-task': { success: boolean };
  'get-connectors': ServiceConnector[];
  'enable-connector': ServiceConnector;
  'disable-connector': ServiceConnector;
  'agent-request': { success: boolean; taskId: string };
}

// Type-safe IPC message creators
export function createIPCRequest<T extends keyof IPCRequestMap>(
  channel: T,
  payload: IPCRequestMap[T]
): IPCMessage {
  return {
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    channel,
    payload,
    timestamp: new Date(),
  };
}

export function createIPCResponse<T extends keyof IPCResponseMap>(
  channel: T,
  payload: IPCResponseMap[T],
  requestId?: string
): IPCMessage {
  return {
    id: requestId || `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    channel: `${channel}-response`,
    payload,
    timestamp: new Date(),
  };
}
