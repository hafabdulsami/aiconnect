// Serve one read-only catalog tool over stateless Streamable HTTP.
import type { IncomingMessage, ServerResponse } from 'node:http';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

const TOOL = {
  name: 'list_books',
  description: 'List the books currently available in the example bookshop.',
  inputSchema: { type: 'object' as const, properties: {}, additionalProperties: false },
  annotations: { readOnlyHint: true },
};

function catalogServer(): Server {
  const server = new Server({ name: 'svelte-bookshop', version: '1.0.0' }, { capabilities: { tools: {} } });
  server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: [TOOL] }));
  server.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
    if (params.name !== TOOL.name || Object.keys(params.arguments ?? {}).length > 0) {
      return { isError: true, content: [{ type: 'text', text: 'Expected list_books with no arguments.' }] };
    }
    console.info('[MCP] list_books executed');
    return { content: [{ type: 'text', text: 'The Glass Orchard (BK-104), The Quiet Atlas (BK-207)' }] };
  });
  return server;
}

export async function handleMcp(request: IncomingMessage, response: ServerResponse): Promise<void> {
  if (request.method !== 'POST') {
    response.writeHead(405, { Allow: 'POST' }).end();
    return;
  }

  const server = catalogServer();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  // Each request owns its transport, so it can be released when the response closes.
  response.on('close', () => void server.close());
  await server.connect(transport);
  await transport.handleRequest(request, response);
}
