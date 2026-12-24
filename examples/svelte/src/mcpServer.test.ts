// Exercise discovery and tool execution over real HTTP with the public AI Connect API.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { McpToolSource, runConversation } from '@tensorpass/aiconnect';
import type { ProviderSession } from '@tensorpass/aiconnect';
import { createAnswerStream } from './answerStream.ts';
import { handleMcp } from './mcpServer.ts';

test('the conversation discovers the catalog, executes its MCP tool and streams an answer', async (t) => {
  const server = createServer((request, response) => {
    void handleMcp(request, response).catch(() => response.writeHead(500).end());
  });
  server.listen(0, '127.0.0.1');
  t.after(() => new Promise<void>((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const tools = new McpToolSource(`http://127.0.0.1:${address.port}/api/mcp`);
  let answer = '';
  const stream = createAnswerStream((text) => { answer = text; });
  const results: string[] = [];

  // Script the model to keep the test independent of an AI account and provider availability.
  const session: ProviderSession = {
    providerId: 'test',
    model: 'test',
    async chat({ messages, tools: offered, onText }) {
      const lastMessage = messages.at(-1);
      if (lastMessage?.role === 'tool') {
        assert.match(String(lastMessage.content), /The Glass Orchard \(BK-104\)/);
        onText?.('Try ');
        onText?.('The Glass Orchard.');
        return {
          message: { role: 'assistant', content: 'Try The Glass Orchard.' },
          model: 'test',
          finishReason: 'stop',
        };
      }
      assert.deepEqual(offered?.map(({ name }) => name), ['list_books']);
      onText?.('Let me check the catalog.');
      return {
        message: {
          role: 'assistant',
          content: 'Let me check the catalog.',
          toolCalls: [{ id: 'catalog', name: 'list_books', arguments: {} }],
        },
        model: 'test',
        finishReason: 'toolCalls',
      };
    },
  };

  const messages = await runConversation({
    session,
    tools,
    messages: [{ role: 'user', content: 'Which books are available?' }],
    onText: stream.onText,
    onToolCall: stream.onToolCall,
    onToolResult: (call, result) => results.push(`${call.name}: ${result}`),
  });
  assert.deepEqual(results, ['list_books: The Glass Orchard (BK-104), The Quiet Atlas (BK-207)']);
  assert.equal(answer, 'Let me check the catalog.\n\nTry The Glass Orchard.');
  stream.finish(messages);
  assert.equal(answer, 'Let me check the catalog.\n\nTry The Glass Orchard.');
});
