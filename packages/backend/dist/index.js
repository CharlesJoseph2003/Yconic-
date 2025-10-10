"use strict";
// Backend process for AI Assistant
// This process handles business logic and communicates with the main process via IPC
// Mock data stores
const tasks = [];
const connectors = [];
const apiKeys = new Map();
// Handle messages from main process
process.on('message', async (message) => {
    try {
        const response = await handleMessage(message);
        process.send(response);
    }
    catch (error) {
        process.send({
            id: message.id,
            error: error.message,
            success: false,
        });
    }
});
async function handleMessage(message) {
    const { id, channel, payload } = message;
    switch (channel) {
        case 'get-user-config':
            return {
                id,
                payload: {
                    theme: 'system',
                    language: 'en',
                },
                success: true,
            };
        case 'set-user-config':
            return {
                id,
                payload: { success: true },
                success: true,
            };
        case 'create-task':
            const newTask = {
                id: Date.now().toString(),
                type: payload.type,
                content: payload.content,
                status: 'pending',
                createdAt: new Date(),
            };
            tasks.push(newTask);
            return {
                id,
                payload: newTask,
                success: true,
            };
        case 'get-tasks':
            return {
                id,
                payload: tasks,
                success: true,
            };
        case 'update-task':
            const taskIndex = tasks.findIndex(t => t.id === payload.id);
            if (taskIndex !== -1) {
                tasks[taskIndex] = { ...tasks[taskIndex], ...payload.updates };
                return {
                    id,
                    payload: tasks[taskIndex],
                    success: true,
                };
            }
            return {
                id,
                error: 'Task not found',
                success: false,
            };
        case 'delete-task':
            const deleteIndex = tasks.findIndex(t => t.id === payload.id);
            if (deleteIndex !== -1) {
                tasks.splice(deleteIndex, 1);
                return {
                    id,
                    payload: { success: true },
                    success: true,
                };
            }
            return {
                id,
                error: 'Task not found',
                success: false,
            };
        case 'get-connectors':
            return {
                id,
                payload: connectors,
                success: true,
            };
        case 'enable-connector':
            const connector = {
                id: payload.id,
                config: payload.config,
                isEnabled: true,
                enabledAt: new Date(),
            };
            const existingIndex = connectors.findIndex(c => c.id === payload.id);
            if (existingIndex !== -1) {
                connectors[existingIndex] = connector;
            }
            else {
                connectors.push(connector);
            }
            return {
                id,
                payload: connector,
                success: true,
            };
        case 'disable-connector':
            const disableIndex = connectors.findIndex(c => c.id === payload.id);
            if (disableIndex !== -1) {
                connectors[disableIndex].isEnabled = false;
                return {
                    id,
                    payload: connectors[disableIndex],
                    success: true,
                };
            }
            return {
                id,
                error: 'Connector not found',
                success: false,
            };
        case 'set-api-key':
            apiKeys.set(payload.service, payload.key);
            return {
                id,
                payload: { success: true },
                success: true,
            };
        case 'get-api-keys':
            const keys = Array.from(apiKeys.entries()).map(([service, key]) => ({
                service,
                key,
                isActive: true,
                createdAt: new Date(),
            }));
            return {
                id,
                payload: keys,
                success: true,
            };
        case 'delete-api-key':
            const deleted = apiKeys.delete(payload.service);
            return {
                id,
                payload: { success: deleted },
                success: deleted,
            };
        default:
            return {
                id,
                error: `Unknown channel: ${channel}`,
                success: false,
            };
    }
}
// Log startup
console.log('Backend process started');
// Handle process termination
process.on('SIGTERM', () => {
    console.log('Backend process terminating...');
    process.exit(0);
});
process.on('SIGINT', () => {
    console.log('Backend process interrupted...');
    process.exit(0);
});
//# sourceMappingURL=index.js.map