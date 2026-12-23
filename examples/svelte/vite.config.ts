// Serve the MCP endpoint on the same origin as the example in dev and preview.
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import type { Connect } from 'vite';
import { handleMcp } from './src/mcpServer.ts';
import { MCP_PATH } from './src/mcpPath.ts';

function addMcp(middlewares: Connect.Server): void {
  middlewares.use(MCP_PATH, (request, response, next) => {
    handleMcp(request, response).catch(next);
  });
}

export default defineConfig({
  plugins: [
    svelte(),
    {
      name: 'svelte-example-mcp',
      configureServer: (server) => addMcp(server.middlewares),
      configurePreviewServer: (server) => addMcp(server.middlewares),
    },
  ],
});
