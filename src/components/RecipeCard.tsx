import type { Recipe } from '@/types/recipe';

type Props =
  | { state: 'skeleton' }
  | { state: 'populated'; recipe: Recipe };

export function RecipeCard(props: Props) {
  if (props.state === 'skeleton') {
    return (
      <div
        data-testid="recipe-card-skeleton"
        className="border rounded-lg p-4 animate-pulse"
      >
        <div className="h-6 bg-gray-200 rounded mb-3 w-3/4" />
        <div className="h-4 bg-gray-200 rounded mb-4 w-1/4" />
        <div className="space-y-2 mb-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-3 bg-gray-200 rounded" />
          ))}
        </div>
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-3 bg-gray-200 rounded" />
          ))}
        </div>
      </div>
    );
  }

  const { recipe } = props;
  return (
    <div data-testid="recipe-card" className="border rounded-lg p-4">
      <h2 data-testid="recipe-name" className="text-xl font-bold mb-1">
        {recipe.name}
      </h2>
      <span
        data-testid="recipe-cook-time"
        className="inline-block bg-green-100 text-green-800 text-sm px-2 py-0.5 rounded mb-3"
      >
        {recipe.cookTime}
      </span>
      <h3 className="font-semibold mb-1 text-sm uppercase tracking-wide text-gray-500">
        Ingredients
      </h3>
      <ul data-testid="recipe-ingredients" className="list-disc list-inside mb-3 text-sm">
        {recipe.ingredients.map((ing, i) => (
          <li key={i}>
            {ing.quantity} {ing.item}
          </li>
        ))}
      </ul>
      <h3 className="font-semibold mb-1 text-sm uppercase tracking-wide text-gray-500">
        Instructions
      </h3>
      <ol
        data-testid="recipe-instructions"
        className="list-decimal list-inside space-y-1 text-sm"
      >
        {recipe.instructions.map((step, i) => (
          <li key={i}>{step}</li>
        ))}
      </ol>
    </div>
  );
}
