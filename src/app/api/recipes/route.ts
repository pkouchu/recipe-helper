import { NextRequest, NextResponse } from 'next/server';
import { buildRecipesStream } from '@/lib/recipe-stream';
import { createClient } from '@/lib/anthropic';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const { ingredients } = body;

  if (!Array.isArray(ingredients) || ingredients.length === 0) {
    return NextResponse.json({ error: 'empty_ingredients' }, { status: 400 });
  }

  try {
    const stream = await buildRecipesStream(ingredients, createClient());
    return new Response(stream, {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  } catch {
    return NextResponse.json({ error: 'claude_unavailable' }, { status: 500 });
  }
}
