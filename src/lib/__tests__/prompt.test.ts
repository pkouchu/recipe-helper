import { describe, it, expect } from 'vitest';
import { SYSTEM_PROMPT, buildUserMessage } from '../prompt';

describe('buildUserMessage', () => {
  it('joins multiple ingredients with comma and space', () => {
    expect(buildUserMessage(['chicken', 'soy sauce', 'ginger'])).toBe(
      'Ingredients: chicken, soy sauce, ginger'
    );
  });

  it('handles a single ingredient', () => {
    expect(buildUserMessage(['eggs'])).toBe('Ingredients: eggs');
  });
});

describe('SYSTEM_PROMPT', () => {
  it('references the Chopped TV show', () => {
    expect(SYSTEM_PROMPT).toContain('Chopped');
  });

  it('instructs one JSON object per line', () => {
    expect(SYSTEM_PROMPT).toContain('one JSON object per line');
  });

  it('instructs exactly 3 recipes', () => {
    expect(SYSTEM_PROMPT).toContain('exactly 3');
  });

  it('forbids markdown in output', () => {
    expect(SYSTEM_PROMPT).toContain('no markdown');
  });
});
