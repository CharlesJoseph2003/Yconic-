// Backend process for AI Assistant
// This process handles business logic and communicates with the main process via IPC

import { getProvider } from './providers'
import { validateKeyFormat } from './utils/validation'

interface Message {
  id: string
  channel: string
  payload?: any
  timestamp: Date
}

interface BackendResponse {
  id: string
  payload?: any
  error?: string
  success?: boolean
  message?: string
}

// Mock data stores
const tasks: any[] = []
const connectors: any[] = []
const apiKeys: Map<string, string> = new Map()

// Handle messages from main process
process.on('message', async (message: Message) => {
  try {
    const response = await handleMessage(message)
    process.send!(response)
  } catch (error) {
    process.send!({
      id: message.id,
      error: (error as Error).message,
      success: false,
    })
  }
})

async function handleMessage(message: Message): Promise<BackendResponse> {
  const { id, channel, payload } = message

  switch (channel) {
    case 'get-user-config':
      return {
        id,
        payload: {
          theme: 'system',
          language: 'en',
        },
        success: true,
      }

    case 'set-user-config':
      return {
        id,
        payload: { success: true },
        success: true,
      }

    case 'create-task':
      const newTask = {
        id: Date.now().toString(),
        type: payload.type,
        content: payload.content,
        status: 'pending',
        createdAt: new Date(),
      }
      tasks.push(newTask)
      return {
        id,
        payload: newTask,
        success: true,
      }

    case 'get-tasks':
      return {
        id,
        payload: tasks,
        success: true,
      }

    case 'update-task':
      const taskIndex = tasks.findIndex(t => t.id === payload.id)
      if (taskIndex !== -1) {
        tasks[taskIndex] = { ...tasks[taskIndex], ...payload.updates }
        return {
          id,
          payload: tasks[taskIndex],
          success: true,
        }
      }
      return {
        id,
        error: 'Task not found',
        success: false,
      }

    case 'delete-task':
      const deleteIndex = tasks.findIndex(t => t.id === payload.id)
      if (deleteIndex !== -1) {
        tasks.splice(deleteIndex, 1)
        return {
          id,
          payload: { success: true },
          success: true,
        }
      }
      return {
        id,
        error: 'Task not found',
        success: false,
      }

    case 'get-connectors':
      return {
        id,
        payload: connectors,
        success: true,
      }

    case 'enable-connector':
      const connector = {
        id: payload.id,
        config: payload.config,
        isEnabled: true,
        enabledAt: new Date(),
      }
      const existingIndex = connectors.findIndex(c => c.id === payload.id)
      if (existingIndex !== -1) {
        connectors[existingIndex] = connector
      } else {
        connectors.push(connector)
      }
      return {
        id,
        payload: connector,
        success: true,
      }

    case 'disable-connector':
      const disableIndex = connectors.findIndex(c => c.id === payload.id)
      if (disableIndex !== -1) {
        connectors[disableIndex].isEnabled = false
        return {
          id,
          payload: connectors[disableIndex],
          success: true,
        }
      }
      return {
        id,
        error: 'Connector not found',
        success: false,
      }

    case 'set-api-key':
      apiKeys.set(payload.service, payload.key)
      return {
        id,
        payload: { success: true },
        success: true,
      }

    case 'get-api-keys':
      const keys = Array.from(apiKeys.entries()).map(([service, key]) => ({
        service,
        key,
        isActive: true,
        createdAt: new Date(),
      }))
      return {
        id,
        payload: keys,
        success: true,
      }

    case 'delete-api-key':
      const deleted = apiKeys.delete(payload.service)
      return {
        id,
        payload: { success: deleted },
        success: deleted,
      }

    case 'api-key-test':
      try {
        const { provider, key } = payload

        // Validate key format first
        const validation = validateKeyFormat(provider, key)
        if (!validation.isValid) {
          return {
            id,
            success: false,
            error: validation.error,
          }
        }

        // Get provider implementation
        const providerImpl = getProvider(provider)
        if (!providerImpl) {
          return {
            id,
            success: false,
            error: `Provider ${provider} not supported`,
          }
        }

        // Test connection
        const result = await providerImpl.testConnection(key)

        return {
          id,
          success: result.isValid,
          error: result.error,
          message: result.isValid ? 'Connection successful!' : result.error,
          payload: result.accountInfo,
        }
      } catch (error) {
        return {
          id,
          success: false,
          error: (error as Error).message,
        }
      }

    case 'ai-request':
      try {
        const { provider, prompt, options } = payload

        // Check if we have the API key cached
        let apiKey = apiKeys.get(provider)

        if (!apiKey) {
          return {
            id,
            success: false,
            error: `No API key configured for ${provider}. Please add your API key in settings.`,
          }
        }

        // Get provider implementation
        const providerImpl = getProvider(provider)
        if (!providerImpl) {
          return {
            id,
            success: false,
            error: `Provider ${provider} not supported`,
          }
        }

        // Make the AI request
        const result = await providerImpl.makeRequest(apiKey, prompt, options)

        return {
          id,
          success: true,
          payload: result,
        }
      } catch (error: any) {
        // Handle authentication errors
        if (error.message?.includes('401') || error.message?.includes('unauthorized')) {
          return {
            id,
            success: false,
            error: 'Invalid API key. Please verify your API key in settings.',
          }
        }

        // Handle rate limit errors
        if (error.message?.includes('429') || error.message?.includes('rate limit')) {
          return {
            id,
            success: false,
            error: 'Rate limit exceeded. Please try again later.',
          }
        }

        // Handle insufficient credits
        if (error.message?.includes('402') || error.message?.includes('insufficient')) {
          return {
            id,
            success: false,
            error: 'Insufficient credits. Please check your account balance.',
          }
        }

        return {
          id,
          success: false,
          error: error.message || 'AI request failed',
        }
      }

    default:
      return {
        id,
        error: `Unknown channel: ${channel}`,
        success: false,
      }
  }
}

// Log startup
console.log('Backend process started')

// Handle process termination
process.on('SIGTERM', () => {
  console.log('Backend process terminating...')
  process.exit(0)
})

process.on('SIGINT', () => {
  console.log('Backend process interrupted...')
  process.exit(0)
})
