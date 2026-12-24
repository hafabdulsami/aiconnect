// Keep the displayed answer across tool steps, including providers that do not stream their text.
import { appendAnswer } from '@tensorpass/aiconnect';
import type { ChatMessage } from '@tensorpass/aiconnect';

export function createAnswerStream(show: (answer: string) => void) {
  let answer = '';
  let newStep = false;
  return {
    onText(delta: string): void {
      if (!delta) {
        return;
      }
      answer = appendAnswer(answer, delta, newStep);
      newStep = false;
      show(answer);
    },
    onToolCall(): void {
      newStep = true;
    },
    finish(messages: ChatMessage[]): void {
      // A provider may return a step without streaming it; use every assistant step, not just the last.
      const complete = messages.reduce((text, message) => message.role === 'assistant' && message.content
        ? appendAnswer(text, message.content, true) : text, '');
      show(complete || answer);
    },
  };
}
