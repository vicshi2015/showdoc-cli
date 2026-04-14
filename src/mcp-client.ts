import fetch from 'node-fetch';

export interface McpConfig {
  url: string;
  token: string;
}

export interface McpRequest {
  jsonrpc: '2.0';
  id: number;
  method: string;
  params?: Record<string, unknown>;
}

export interface McpResponse {
  jsonrpc: '2.0';
  id: number;
  result?: Record<string, unknown>;
  error?: {
    code: number;
    message: string;
    data?: unknown;
  };
}

let requestId = 0;

export class McpClient {
  private config: McpConfig;

  constructor(config: McpConfig) {
    this.config = config;
  }

  private async sendRequest(method: string, params?: Record<string, unknown>): Promise<unknown> {
    const request: McpRequest = {
      jsonrpc: '2.0',
      id: ++requestId,
      method,
      ...(params !== undefined ? { params } : {}),
    };

    const response = await fetch(this.config.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.config.token}`,
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = (await response.json()) as McpResponse;

    if (data.error) {
      throw new Error(`MCP Error [${data.error.code}]: ${data.error.message}`);
    }

    return data.result;
  }

  async initialize(): Promise<unknown> {
    return this.sendRequest('initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: {
        name: 'showdoc-cli',
        version: '1.0.0',
      },
    });
  }

  async listTools(): Promise<unknown> {
    return this.sendRequest('tools/list');
  }

  async callTool(name: string, args: Record<string, unknown> = {}): Promise<unknown> {
    const result = await this.sendRequest('tools/call', {
      name,
      arguments: args,
    }) as { content?: Array<{ type: string; text: string }> };

    if (result?.content?.[0]?.text) {
      try {
        return JSON.parse(result.content[0].text);
      } catch {
        return result.content[0].text;
      }
    }

    return result;
  }
}
