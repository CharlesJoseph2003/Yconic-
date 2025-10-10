"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IPCManager = void 0;
const shared_1 = require("@ai-assistant/shared");
class IPCManager {
    constructor(backendService) {
        this.backendService = backendService;
    }
    initialize() {
        (0, shared_1.log)('info', 'Initializing IPC manager...');
        // Listen for messages from the main process
        process.on('message', this.handleMessage.bind(this));
        (0, shared_1.log)('info', 'IPC manager initialized');
    }
    cleanup() {
        (0, shared_1.log)('info', 'Cleaning up IPC manager...');
        // Remove listeners if needed
    }
    async handleMessage(message) {
        try {
            (0, shared_1.log)('info', 'Received IPC message', { channel: message.channel, id: message.id });
            let response;
            switch (message.channel) {
                case 'get-user-config':
                    response = await this.backendService.getUserConfig();
                    break;
                case 'set-user-config':
                    response = await this.backendService.setUserConfig(message.payload);
                    break;
                case 'create-task':
                    response = await this.backendService.createTask(message.payload.type, message.payload.content);
                    break;
                case 'get-tasks':
                    response = await this.backendService.getTasks();
                    break;
                case 'update-task':
                    response = await this.backendService.updateTask(message.payload.id, message.payload.updates);
                    break;
                case 'delete-task':
                    const deleted = await this.backendService.deleteTask(message.payload.id);
                    response = { success: deleted };
                    break;
                case 'get-connectors':
                    response = await this.backendService.getConnectors();
                    break;
                case 'enable-connector':
                    response = await this.backendService.enableConnector(message.payload.id, message.payload.config);
                    break;
                case 'disable-connector':
                    response = await this.backendService.disableConnector(message.payload.id);
                    break;
                case 'set-api-key':
                    response = await this.backendService.setApiKey(message.payload.service, message.payload.key);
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
            const responseMessage = (0, shared_1.createIPCResponse)(message.channel, response, message.id);
            this.sendMessage(responseMessage);
        }
        catch (error) {
            (0, shared_1.log)('error', 'Error handling IPC message', {
                channel: message.channel,
                id: message.id,
                error
            });
            // Send error response
            const errorResponse = (0, shared_1.createIPCResponse)(message.channel, { error: error instanceof Error ? error.message : 'Unknown error' }, message.id);
            this.sendMessage(errorResponse);
        }
    }
    sendMessage(message) {
        if (process.send) {
            process.send(message);
            (0, shared_1.log)('info', 'Sent IPC response', { channel: message.channel, id: message.id });
        }
        else {
            (0, shared_1.log)('error', 'Cannot send IPC message: process.send is not available');
        }
    }
    // Method to send unsolicited messages (e.g., status updates)
    sendStatusUpdate(status) {
        const message = {
            id: `status-${Date.now()}`,
            channel: 'agent-status',
            payload: status,
            timestamp: new Date(),
        };
        this.sendMessage(message);
    }
}
exports.IPCManager = IPCManager;
//# sourceMappingURL=IPCManager.js.map