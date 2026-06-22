import { describe, it, expect, vi } from 'vitest';
import { buildRecipesStream } from '../recipe-stream';
import type Anthropic from '@anthropic-ai/sdk';

const R1 = '{"name":"Stir Fry","cookTime":"15 min","ingredients":[{"item":"chicken","quantity":"200g"}],"instructions":["Heat oil.","Add chicken.","Toss."]}\n';
const R2 = '{"name":"Soup","cookTime":"30 min","ingredients":[{"item":"chicken","quantity":"300g"}],"instructions":["Boil water.","Add chicken.","Simmer."]}\n';
const R3 = '{"name":"Salad","cookTime":"5 min","ingredients":[{"item":"chicken","quantity":"100g"}],"instructions":["Shred.","Mix."]}\n';

function makeAsyncIterator(chunks: string[]) {
  return {
    async *[Symbol.asyncIterator]() {
      for (const text of chunks) {
        yield { type: 'content_block_delta' as const, delta: { type: 'text_delta' as const, text } };
      }
    },
  };
}

function makeMockClient(chunks: string[]) {
  return {
    messages: {
      stream: vi.fn().mockReturnValue(makeAsyncIterator(chunks)),
    },
  } as unknown as Anthropic;
}

async function readStream(stream: ReadableStream): Promise<string> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let result = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    result += decoder.decode(value, { stream: true });
  }
  return result;
}

describe('buildRecipesStream', () => {
  it('pipes all SDK text chunks into the returned ReadableStream', async () => {
    const client = makeMockClient([R1, R2, R3]);
    const stream = await buildRecipesStream(['chicken', 'soy sauce'], client);
    const output = await readStream(stream);
    const lines = output.trim().split('\n').filter(Boolean);
    expect(lines).toHaveLength(3);
    expect(JSON.parse(lines[0]).name).toBe('Stir Fry');
    expect(JSON.parse(lines[1]).name).toBe('Soup');
    expect(JSON.parse(lines[2]).name).toBe('Salad');
  });

  it('passes all ingredients in the user message', async () => {
    const client = makeMockClient([R1, R2, R3]);
    await buildRecipesStream(['chicken', 'soy sauce', 'ginger'], client);
    const call = (client.messages.stream as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(call.messages[0].content).toContain('chicken');
    expect(call.messages[0].content).toContain('soy sauce');
    expect(call.messages[0].content).toContain('ginger');
  });

  it('uses the claude-haiku-4-5 model', async () => {
    const client = makeMockClient([R1, R2, R3]);
    await buildRecipesStream(['chicken'], client);
    const call = (client.messages.stream as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(call.model).toBe('claude-haiku-4-5');
  });

  it('ignores non-text-delta events', async () => {
    const client = {
      messages: {
        stream: vi.fn().mockReturnValue({
          async *[Symbol.asyncIterator]() {
            yield { type: 'message_start', message: {} };
            yield { type: 'content_block_delta', delta: { type: 'text_delta', text: R1 } };
            yield { type: 'message_stop' };
          },
        }),
      },
    } as unknown as Anthropic;
    const stream = await buildRecipesStream(['chicken'], client);
    const output = await readStream(stream);
    expect(output).toBe(R1);
  });
});
