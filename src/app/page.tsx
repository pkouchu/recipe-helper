'use client';
import { useState } from 'react';
import { IngredientChipInput } from '@/components/IngredientChipInput';
import { RecipeCard } from '@/components/RecipeCard';
import type { Recipe, ApiError } from '@/types/recipe';

type PageState = 'idle' | 'loading' | 'done' | 'error';

const ERROR_MESSAGES: Record<ApiError['error'], string> = {
  empty_ingredients: 'Please add at least one ingredient.',
  claude_unavailable: 'Recipe service is unavailable. Please try again.',
  stream_error: 'Connection interrupted. Please try again.',
};

export default function Home() {
  const [chips, setChips] = useState<string[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [pageState, setPageState] = useState<PageState>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  async function handleSubmit() {
    setPageState('loading');
    setRecipes([]);
    setErrorMessage('');

    try {
      const res = await fetch('/api/recipes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ingredients: chips }),
      });

      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({ error: 'stream_error' }));
        const code = (err.error ?? 'stream_error') as ApiError['error'];
        setErrorMessage(ERROR_MESSAGES[code] ?? ERROR_MESSAGES.stream_error);
        setPageState('error');
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop()!;
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const recipe = JSON.parse(line) as Recipe;
            setRecipes(prev => [...prev, recipe]);
          } catch {
            // skip malformed line — remaining cards still render
          }
        }
      }

      // flush any remaining buffered content (last line without trailing newline)
      if (buffer.trim()) {
        try {
          const recipe = JSON.parse(buffer) as Recipe;
          setRecipes(prev => [...prev, recipe]);
        } catch {
          // skip malformed line
        }
      }

      setPageState('done');
    } catch {
      setErrorMessage(ERROR_MESSAGES.stream_error);
      setPageState('error');
    }
  }

  const showCards = pageState === 'loading' || pageState === 'done';

  return (
    <main className="max-w-5xl mx-auto px-6 py-10">
      <h1 className="text-3xl font-bold mb-1">Recipe Helper</h1>
      <p className="text-gray-500 mb-6">
        Add your ingredients and get 3 Chopped-style recipes.
      </p>

      <div className="mb-4">
        <IngredientChipInput chips={chips} onChange={setChips} />
      </div>

      <button
        data-testid="get-recipes-button"
        onClick={handleSubmit}
        disabled={chips.length === 0 || pageState === 'loading'}
        className="mb-8 px-6 py-2 bg-blue-600 text-white rounded font-medium
                   hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed
                   transition-colors"
      >
        {pageState === 'loading' ? 'Finding recipes…' : 'Get Recipes'}
      </button>

      {pageState === 'error' && (
        <div
          data-testid="error-banner"
          className="mb-6 p-3 bg-red-50 text-red-700 rounded border border-red-200"
        >
          {errorMessage}
        </div>
      )}

      {showCards && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[0, 1, 2].map(i =>
            recipes[i] ? (
              <RecipeCard key={i} state="populated" recipe={recipes[i]} />
            ) : (
              <RecipeCard key={i} state="skeleton" />
            )
          )}
        </div>
      )}
    </main>
  );
}
