import { test, expect } from '@playwright/test';

test('returns 400 for empty ingredients array', async ({ request }) => {
  const res = await request.post('/api/recipes', {
    data: { ingredients: [] },
  });
  expect(res.status()).toBe(400);
  const body = await res.json();
  expect(body.error).toBe('empty_ingredients');
});

test('returns 400 for missing ingredients field', async ({ request }) => {
  const res = await request.post('/api/recipes', {
    data: {},
  });
  expect(res.status()).toBe(400);
  const body = await res.json();
  expect(body.error).toBe('empty_ingredients');
});

test('returns 400 for non-array ingredients', async ({ request }) => {
  const res = await request.post('/api/recipes', {
    data: { ingredients: 'chicken' },
  });
  expect(res.status()).toBe(400);
  const body = await res.json();
  expect(body.error).toBe('empty_ingredients');
});
