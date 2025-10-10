import { Task, UserConfig, ServiceConnector, log } from '@ai-assistant/shared';

interface ApiKey {
  service: string;
  key: string;
  isActive: boolean;
  createdAt: Date;
  lastUsed?: Date;
}

export class BackendService {
  private tasks: Map<string, Task> = new Map();
  private userConfig: UserConfig | null = null;
  private connectors: Map<string, ServiceConnector> = new Map();
  private apiKeys: Map<string, ApiKey> = new Map();

  async initialize(): Promise<void> {
    log('info', 'Initializing backend service...');
    
    // Load user configuration
    await this.loadUserConfig();
    
    // Initialize service connectors
    await this.initializeConnectors();
    
    log('info', 'Backend service initialized');
  }

  async cleanup(): Promise<void> {
    log('info', 'Cleaning up backend service...');
    
    // Clean up any ongoing tasks
    this.tasks.clear();
    
    // Clean up connectors
    this.connectors.clear();
    
    // Clear API keys from memory
    this.apiKeys.clear();
    
    log('info', 'Backend service cleaned up');
  }

  // User configuration methods
  async getUserConfig(): Promise<UserConfig | null> {
    return this.userConfig;
  }

  async setUserConfig(config: UserConfig): Promise<UserConfig> {
    this.userConfig = config;
    // TODO: Persist to storage
    log('info', 'User configuration updated', { userId: config.id });
    return config;
  }

  // Task management methods
  async createTask(type: Task['type'], content: string): Promise<Task> {
    const task: Task = {
      id: `task-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type,
      content,
      status: 'pending',
      createdAt: new Date(),
    };

    this.tasks.set(task.id, task);
    log('info', 'Task created', { taskId: task.id, type });

    // Start processing the task asynchronously
    this.processTask(task.id);

    return task;
  }

  async getTasks(): Promise<Task[]> {
    return Array.from(this.tasks.values());
  }

  async updateTask(id: string, updates: Partial<Task>): Promise<Task> {
    const task = this.tasks.get(id);
    if (!task) {
      throw new Error(`Task not found: ${id}`);
    }

    const updatedTask = { ...task, ...updates };
    this.tasks.set(id, updatedTask);
    
    log('info', 'Task updated', { taskId: id, updates });
    return updatedTask;
  }

  async deleteTask(id: string): Promise<boolean> {
    const deleted = this.tasks.delete(id);
    if (deleted) {
      log('info', 'Task deleted', { taskId: id });
    }
    return deleted;
  }

  // Service connector methods
  async getConnectors(): Promise<ServiceConnector[]> {
    return Array.from(this.connectors.values());
  }

  async enableConnector(id: string, config?: Record<string, any>): Promise<ServiceConnector> {
    let connector = this.connectors.get(id);
    
    if (!connector) {
      // Create new connector
      connector = {
        id,
        name: this.getConnectorName(id),
        type: this.getConnectorType(id),
        isEnabled: true,
        config: config || {},
      };
    } else {
      connector = {
        ...connector,
        isEnabled: true,
        config: { ...connector.config, ...config },
      };
    }

    this.connectors.set(id, connector);
    log('info', 'Connector enabled', { connectorId: id });
    
    return connector;
  }

  async disableConnector(id: string): Promise<ServiceConnector> {
    const connector = this.connectors.get(id);
    if (!connector) {
      throw new Error(`Connector not found: ${id}`);
    }

    const updatedConnector = { ...connector, isEnabled: false };
    this.connectors.set(id, updatedConnector);
    
    log('info', 'Connector disabled', { connectorId: id });
    return updatedConnector;
  }

  // API Key management methods
  async setApiKey(service: string, key: string): Promise<{ success: boolean; message?: string }> {
    try {
      const apiKey: ApiKey = {
        service,
        key,
        isActive: true,
        createdAt: new Date(),
      };

      this.apiKeys.set(service, apiKey);
      log('info', 'API key set', { service });

      return { success: true };
    } catch (error) {
      log('error', 'Failed to set API key', { service, error });
      return { success: false, message: 'Failed to store API key' };
    }
  }

  async getApiKeys(): Promise<Omit<ApiKey, 'key'>[]> {
    return Array.from(this.apiKeys.values()).map(({ key, ...apiKey }) => apiKey);
  }

  async deleteApiKey(service: string): Promise<{ success: boolean; message?: string }> {
    const deleted = this.apiKeys.delete(service);
    if (deleted) {
      log('info', 'API key deleted', { service });
      return { success: true };
    }
    return { success: false, message: 'API key not found' };
  }

  // Private methods
  private async loadUserConfig(): Promise<void> {
    // TODO: Load from persistent storage
    log('info', 'Loading user configuration...');
  }

  private async initializeConnectors(): Promise<void> {
    // Initialize default connectors
    const defaultConnectors = [
      { id: 'google', name: 'Google Services', type: 'google' as const },
      { id: 'stripe', name: 'Stripe Payments', type: 'stripe' as const },
      { id: 'openai', name: 'OpenAI', type: 'custom' as const },
      { id: 'anthropic', name: 'Anthropic Claude', type: 'custom' as const },
      { id: 'custom', name: 'Custom API', type: 'custom' as const },
    ];

    for (const connector of defaultConnectors) {
      this.connectors.set(connector.id, {
        ...connector,
        isEnabled: false,
        config: {},
      });
    }

    log('info', 'Service connectors initialized');
  }

  private async processTask(taskId: string): Promise<void> {
    const task = this.tasks.get(taskId);
    if (!task) return;

    try {
      // Update task status
      await this.updateTask(taskId, { status: 'processing' });

      // Process the task based on content and available connectors
      const result = await this.executeTask(task);

      // Complete the task
      await this.updateTask(taskId, {
        status: 'completed',
        completedAt: new Date(),
        result,
      });

      log('info', 'Task completed', { taskId });

    } catch (error) {
      log('error', 'Task processing failed', { taskId, error });
      
      await this.updateTask(taskId, {
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  private async executeTask(task: Task): Promise<string> {
    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000));

    const content = task.content.toLowerCase();

    // Simple task routing based on content
    if (content.includes('weather')) {
      return this.handleWeatherRequest(content);
    } else if (content.includes('email') || content.includes('gmail')) {
      return this.handleEmailRequest(content);
    } else if (content.includes('calendar') || content.includes('schedule')) {
      return this.handleCalendarRequest(content);
    } else if (content.includes('payment') || content.includes('stripe')) {
      return this.handlePaymentRequest(content);
    } else if (content.includes('code') || content.includes('programming')) {
      return this.handleCodeRequest(content);
    } else {
      return this.handleGeneralRequest(content);
    }
  }

  private handleWeatherRequest(content: string): string {
    return "I'd be happy to help you with weather information! To get current weather data, I would need to connect to a weather API service. You can add your weather API key in the API Keys section to enable this functionality.";
  }

  private handleEmailRequest(content: string): string {
    const gmailConnector = this.connectors.get('google');
    if (!gmailConnector?.isEnabled) {
      return "To help with email tasks, please enable the Google Services connector in the Connectors section. This will allow me to access Gmail and manage your emails.";
    }
    return "I can help you manage your emails! With the Google Services connector enabled, I can read, send, and organize your Gmail messages. What specific email task would you like me to help with?";
  }

  private handleCalendarRequest(content: string): string {
    const googleConnector = this.connectors.get('google');
    if (!googleConnector?.isEnabled) {
      return "To manage your calendar, please enable the Google Services connector. This will give me access to Google Calendar to help schedule events and manage your appointments.";
    }
    return "I can help you with calendar management! I can create events, check your schedule, and send meeting invitations. What would you like me to do with your calendar?";
  }

  private handlePaymentRequest(content: string): string {
    const stripeConnector = this.connectors.get('stripe');
    if (!stripeConnector?.isEnabled) {
      return "For payment-related tasks, please configure the Stripe connector in the Connectors section. This will allow me to help with payment processing and billing.";
    }
    return "I can assist with payment processing! With Stripe connected, I can help create payment links, manage subscriptions, and handle billing tasks. What payment task can I help you with?";
  }

  private handleCodeRequest(content: string): string {
    const openaiKey = this.apiKeys.get('openai');
    const anthropicKey = this.apiKeys.get('anthropic');
    
    if (!openaiKey && !anthropicKey) {
      return "I can help you with coding! For more advanced AI-powered coding assistance, consider adding an OpenAI or Anthropic API key in the API Keys section.";
    }
    return "I can help you with coding! I can write code, debug issues, explain programming concepts, and review your code. What programming task would you like assistance with?";
  }

  private handleGeneralRequest(content: string): string {
    const responses = [
      "I understand you'd like help with that. To provide more specific assistance, you might want to connect relevant services in the Connectors section.",
      "I'm here to help! For more advanced capabilities, consider adding API keys for AI services like OpenAI or Anthropic.",
      "That's an interesting request! I can provide better assistance once you've configured the appropriate service connectors.",
      "I'd be happy to help with that task. Setting up the relevant connectors and API keys will unlock more powerful capabilities.",
    ];
    
    return responses[Math.floor(Math.random() * responses.length)];
  }

  private getConnectorName(id: string): string {
    const names: Record<string, string> = {
      google: 'Google Services',
      stripe: 'Stripe Payments',
      openai: 'OpenAI',
      anthropic: 'Anthropic Claude',
      custom: 'Custom API',
    };
    return names[id] || id;
  }

  private getConnectorType(id: string): ServiceConnector['type'] {
    if (id === 'google' || id === 'stripe') {
      return id as 'google' | 'stripe';
    }
    return 'custom';
  }
}
