interface Message {
    id: string;
    channel: string;
    payload?: any;
    timestamp: Date;
}
interface BackendResponse {
    id: string;
    payload?: any;
    error?: string;
    success?: boolean;
}
declare const tasks: any[];
declare const connectors: any[];
declare const apiKeys: Map<string, string>;
declare function handleMessage(message: Message): Promise<BackendResponse>;
//# sourceMappingURL=index.d.ts.map