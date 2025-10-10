import { BackendService } from '../services/BackendService';
export declare class IPCManager {
    private backendService;
    constructor(backendService: BackendService);
    initialize(): void;
    cleanup(): void;
    private handleMessage;
    private sendMessage;
    sendStatusUpdate(status: any): void;
}
//# sourceMappingURL=IPCManager.d.ts.map