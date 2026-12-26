import path from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { config } from '../config.js';

export type McpTool = { name: string; description?: string; inputSchema?: Record<string, unknown> };

export class PlaywrightMcp {
  private client = new Client({ name: 'naukri-ai-agent', version: '1.0.0' }, { capabilities: {} });
  private transport?: StdioClientTransport;
  private tools: McpTool[] = [];

  async connect(): Promise<void> {
    const args = ['-y', '@playwright/mcp@latest'];
    if (config.cdpEndpoint) args.push(`--cdp-endpoint=${config.cdpEndpoint}`);
    else args.push(`--user-data-dir=${config.userDataDir}`);
    this.transport = new StdioClientTransport({
      command: process.platform === 'win32' ? 'npx.cmd' : 'npx',
      args,
      cwd: process.cwd(),
      stderr: 'inherit',
    });
    await this.client.connect(this.transport);
    const result = await this.client.listTools();
    this.tools = result.tools as McpTool[];
    console.log(`Connected to Playwright MCP. Discovered ${this.tools.length} tools.`);
  }

  listTools(): McpTool[] { return this.tools; }

  findTool(pattern: RegExp): McpTool {
    const found = this.tools.find(t => pattern.test(t.name));
    if (!found) throw new Error(`Required Playwright MCP tool not found: ${pattern}. Available: ${this.tools.map(t => t.name).join(', ')}`);
    return found;
  }

  async call(pattern: RegExp, args: Record<string, unknown> = {}): Promise<string> {
    const tool = this.findTool(pattern);
    const result = await this.client.callTool({ name: tool.name, arguments: args });
    const content = (result.content ?? []) as Array<{ type?: string; text?: string }>;
    const text = content.filter(c => c.type === 'text').map(c => c.text ?? '').join('\n');
    if (result.isError) throw new Error(text || `MCP tool ${tool.name} failed`);
    return text || JSON.stringify(result.structuredContent ?? result);
  }

  async navigate(url: string): Promise<string> {
    return this.call(/^browser_navigate$/, { url });
  }
  async snapshot(): Promise<string> {
    return this.call(/^browser_snapshot$/);
  }
  async close(): Promise<void> {
    try { await this.client.close(); } finally { await this.transport?.close(); }
  }
}
