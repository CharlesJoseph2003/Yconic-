import { IPCMessage, createIPCResponse, log } from '@ai-assistant/shared';
import { BackendService } from '../services/BackendService';

export class IPCManager {
  private backendService: BackendService;

  constructor(backendService: BackendService) {
    this.backendService = backendService;
  }

  initialize(): void {
    log('info', 'Initializing IPC manager...');
    
    // Listen for messages from the main process
    process.on('message', this.handleMessage.bind(this));
    
    log('info', 'IPC manager initialized');
  }

  cleanup(): void {
    log('info', 'Cleaning up IPC manager...');
    // Remove listeners if needed
  }

  private async handleMessage(message: IPCMessage): Promise<void> {
    try {
      log('info', 'Received IPC message', { channel: message.channel, id: message.id });

      let response: any;

      switch (message.channel) {
        case 'get-user-config':
          response = await this.backendService.getUserConfig();
          break;

        case 'set-user-config':
          response = await this.backendService.setUserConfig(message.payload);
          break;

        case 'create-task':
          response = await this.backendService.createTask(
            message.payload.type,
            message.payload.content
          );
          break;

        case 'get-tasks':
          response = await this.backendService.getTasks();
          break;

        case 'update-task':
          response = await this.backendService.updateTask(
            message.payload.id,
            message.payload.updates
          );
          break;

        case 'delete-task':
          const deleted = await this.backendService.deleteTask(message.payload.id);
          response = { success: deleted };
          break;

        case 'get-connectors':
          response = await this.backendService.getConnectors();
          break;

        case 'enable-connector':
          response = await this.backendService.enableConnector(
            message.payload.id,
            message.payload.config
          );
          break;

        case 'disable-connector':
          response = await this.backendService.disableConnector(message.payload.id);
          break;

        case 'set-api-key':
          response = await this.backendService.setApiKey(
            message.payload.service,
            message.payload.key
          );
          break;

        case 'get-api-keys':
          response = await this.backendService.getApiKeys();
          break;

        case 'delete-api-key':
          response = await this.backendService.deleteApiKey(message.payload.service);
          break;

        default:
          throw new Error(`Unknown IPC channel: ${message.channel}`);
      }

      // Send response back to main process
      const responseMessage = createIPCResponse(
        message.channel as any,
        response,
        message.id
      );

      this.sendMessage(responseMessage);

    } catch (error) {
      log('error', 'Error handling IPC message', { 
        channel: message.channel, 
        id: message.id, 
        error 
      });

      // Send error response
      const errorResponse = createIPCResponse(
        message.channel as any,
        { error: error instanceof Error ? error.message : 'Unknown error' },
        message.id
      );

      this.sendMessage(errorResponse);
    }
  }

  private sendMessage(message: IPCMessage): void {
    if (process.send) {
      process.send(message);
      log('info', 'Sent IPC response', { channel: message.channel, id: message.id });
    } else {
      log('error', 'Cannot send IPC message: process.send is not available');
    }
  }

  // Method to send unsolicited messages (e.g., status updates)
  public sendStatusUpdate(status: any): void {
    const message: IPCMessage = {
      id: `status-${Date.now()}`,
      channel: 'agent-status',
      payload: status,
      timestamp: new Date(),
    };

    this.sendMessage(message);
  }
}
