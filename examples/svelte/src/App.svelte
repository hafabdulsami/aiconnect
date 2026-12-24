<!-- Connect to AI Wallet and stream a single question using the local book catalog. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { AiConnect, McpToolSource, runConversation } from '@tensorpass/aiconnect';
  import type { ConnectionState } from '@tensorpass/aiconnect';
  import { createAnswerStream } from './answerStream.ts';
  import { MCP_PATH } from './mcpPath.ts';

  const client = new AiConnect();
  const tools = new McpToolSource(MCP_PATH, 'Example bookshop');
  let connection = $state<ConnectionState>(client.state);
  let connecting = $state(false);
  let asking = $state(false);
  let question = $state('Call list_books and tell me the available titles and their catalog codes.');
  let answer = $state('');
  let toolResult = $state('');
  let error = $state('');

  onMount(() => client.subscribe((state) => {
    connection = state;
  }));

  function showError(cause: unknown): void {
    error = cause instanceof Error ? cause.message : String(cause);
  }

  async function connect(): Promise<void> {
    connecting = true;
    error = '';
    try {
      await client.connect();
    } catch (cause) {
      showError(cause);
    } finally {
      connecting = false;
    }
  }

  async function ask(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    const prompt = question.trim();
    if (connection.status !== 'connected' || asking || !prompt) {
      return;
    }

    asking = true;
    answer = '';
    toolResult = '';
    error = '';
    try {
      const stream = createAnswerStream((text) => { answer = text; });
      const messages = await runConversation({
        session: connection.session,
        messages: [
          { role: 'system', content: 'Use list_books before answering questions about the bookshop catalog.' },
          { role: 'user', content: prompt },
        ],
        tools,
        onText: stream.onText,
        onToolCall: stream.onToolCall,
        onToolResult: (call, result) => { toolResult = `${call.name}: ${result}`; },
      });
      stream.finish(messages);
    } catch (cause) {
      showError(cause);
    } finally {
      asking = false;
    }
  }
</script>

<h1>AI Connect bookshop</h1>

{#if connection.status === 'connected'}
  <p>Connected to {connection.providerName}.</p>
{:else}
  {#if connection.status === 'checking' || connecting}
    <p role="status">{connecting ? 'Waiting for AI Wallet…' : 'Checking for AI Wallet…'}</p>
  {:else if connection.status === 'noWallet'}
    <p>Install or enable <a href="https://tensorpass.app">AI Wallet</a> and sign in to an AI account.</p>
  {:else if connection.status === 'error'}
    <p role="alert">{connection.message}</p>
  {/if}
  <button onclick={connect} disabled={connecting || connection.status === 'checking'}>Connect AI Wallet</button>
{/if}

<form onsubmit={ask}>
  <label for="question">Question</label>
  <textarea id="question" bind:value={question} rows="3" disabled={asking}></textarea>
  <button disabled={connection.status !== 'connected' || asking || !question.trim()}>Ask</button>
</form>

{#if asking}
  <p role="status">Waiting for the answer to finish…</p>
{/if}
{#if error}
  <p role="alert">{error}</p>
{/if}
{#if answer}
  <h2>Answer</h2>
  <p class="answer">{answer}</p>
{/if}
{#if toolResult}
  <h2>MCP result</h2>
  <p>{toolResult}</p>
{/if}

<style>
  :global(main) {
    max-width: 42rem;
    margin: 3rem auto;
    padding: 0 1rem;
    font-family: system-ui, sans-serif;
    line-height: 1.5;
  }

  form {
    display: grid;
    gap: 0.5rem;
    margin-top: 1rem;
  }

  button {
    justify-self: start;
  }

  textarea {
    font: inherit;
  }

  .answer {
    white-space: pre-wrap;
  }
</style>
