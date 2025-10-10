import { Task, UserConfig, ServiceConnector } from '@ai-assistant/shared';
interface ApiKey {
    service: string;
    key: string;
    isActive: boolean;
    createdAt: Date;
    lastUsed?: Date;
}
export declare class BackendService {
    private tasks;
    private userConfig;
    private connectors;
    private apiKeys;
    initialize(): Promise<void>;
    cleanup(): Promise<void>;
    getUserConfig(): Promise<UserConfig | null>;
    setUserConfig(config: UserConfig): Promise<UserConfig>;
    createTask(type: Task['type'], content: string): Promise<Task>;
    getTasks(): Promise<Task[]>;
    updateTask(id: string, updates: Partial<Task>): Promise<Task>;
    deleteTask(id: string): Promise<boolean>;
    getConnectors(): Promise<ServiceConnector[]>;
    enableConnector(id: string, config?: Record<string, any>): Promise<ServiceConnector>;
    disableConnector(id: string): Promise<ServiceConnector>;
    setApiKey(service: string, key: string): Promise<{
        success: boolean;
        message?: string;
    }>;
    getApiKeys(): Promise<Omit<ApiKey, 'key'>[]>;
    deleteApiKey(service: string): Promise<{
        success: boolean;
        message?: string;
    }>;
    private loadUserConfig;
    private initializeConnectors;
    private processTask;
    private executeTask;
    private handleWeatherRequest;
    private handleEmailRequest;
    private handleCalendarRequest;
    private handlePaymentRequest;
    private handleCodeRequest;
    private handleGeneralRequest;
    private getConnectorName;
    private getConnectorType;
}
export {};
//# sourceMappingURL=BackendService.d.ts.map