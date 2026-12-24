// Verify the answer shown while streaming and after a provider returns its complete messages.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAnswerStream } from './answerStream.ts';

test('streamed text before and after a tool call remains visible', () => {
  let answer = '';
  const stream = createAnswerStream((text) => { answer = text; });
  stream.onText('Let me ');
  stream.onText('check.');
  stream.onToolCall();
  stream.onToolCall();
  stream.onText('');
  stream.onText('Here ');
  stream.onText('it is.');
  assert.equal(answer, 'Let me check.\n\nHere it is.');
  stream.finish([
    { role: 'assistant', content: 'Let me check.' },
    { role: 'tool', name: 'list_books', toolCallId: 'catalog', content: 'catalog' },
    { role: 'assistant', content: 'Here it is.' },
  ]);
  assert.equal(answer, 'Let me check.\n\nHere it is.');
});

test('finishing also includes text from non-streaming provider steps', () => {
  let answer = '';
  const stream = createAnswerStream((text) => { answer = text; });
  stream.onToolCall();
  stream.onText('Here it is.');
  assert.equal(answer, 'Here it is.');
  stream.finish([
    { role: 'assistant', content: 'Let me check.' },
    { role: 'tool', name: 'list_books', toolCallId: 'catalog', content: 'catalog' },
    { role: 'assistant', content: 'Here it is.' },
  ]);
  assert.equal(answer, 'Let me check.\n\nHere it is.');
});
