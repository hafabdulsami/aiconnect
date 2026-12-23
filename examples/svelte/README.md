# AI Connect with Svelte

This example connects to the visitor's AI account with AI Wallet. The model can
call a local MCP tool to look up the bookshop's catalog, then stream its answer
into the page. Each question starts a fresh conversation.

## Run from a fresh clone

You need Node.js 26 or later, npm, the AI Wallet browser extension, and an AI
account with a model that supports tool calls. Set up the account in AI Wallet
before opening the example.

```sh
git clone https://github.com/tensorpass/aiconnect.git
cd aiconnect
npm ci
npm run build -w @tensorpass/aiconnect
npm run dev -w @tensorpass/example-svelte
```

Open [localhost:4606](http://localhost:4606), click **Connect AI Wallet**, and
approve access in the wallet. The workspace build makes the local SDK available
to Vite. An SDK console warning about the missing site key is expected for this
local example, which connects through AI Wallet.

## Ask about the catalog

- Call list_books and tell me the available titles and their catalog codes.
- Use the catalog to look up the code for The Quiet Atlas.

The **MCP result** below the answer shows the tool name and the result returned
by the server. Confirm the Vite terminal prints `[MCP] list_books executed` after
you submit the question. That line comes from the tool handler. The catalog
contains **The Glass Orchard (BK-104)** and **The Quiet Atlas (BK-207)**.

## How it works

`App.svelte` subscribes to SDK connection state and calls `client.connect()` on a
button click. Once connected, it passes the wallet session and a `McpToolSource`
to `runConversation`. The SDK discovers the available tool, runs it when the
model requests it, and sends its result back to the model. Svelte appends each
text chunk as the SDK emits it.

Vite hosts the MCP endpoint alongside the page in development and preview. A
deployment of the static bundle needs to serve the MCP endpoint separately.

## Check the example

Run these commands from the repository root after building the core SDK.

```sh
npm run typecheck -w @tensorpass/example-svelte
npm run build -w @tensorpass/example-svelte
npm test -w @tensorpass/example-svelte
npm run preview -w @tensorpass/example-svelte
```

The test uses a scripted model response and a real local HTTP MCP server, so
it can verify tool execution without wallet credentials. Stop the dev server
before starting preview on the same port.
