import type Anthropic from '@anthropic-ai/sdk';
import { SYSTEM_PROMPT, buildUserMessage } from './prompt';

export async function buildRecipesStream(
  ingredients: string[],
  client: Anthropic
): Promise<ReadableStream> {
  const messageStream = client.messages.stream({
    model: 'claude-haiku-4-5',
    max_tokens: 2048,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: buildUserMessage(ingredients) }],
  });

  return new ReadableStream({
    async start(controller) {
      for await (const event of messageStream) {
        if (
          event.type === 'content_block_delta' &&
          event.delta.type === 'text_delta'
        ) {
          controller.enqueue(new TextEncoder().encode(event.delta.text));
        }
      }
      controller.close();
    },
  });
}
