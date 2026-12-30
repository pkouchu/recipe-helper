import { test, expect } from '../break-fixture';
import { RecipePage } from '../pages/RecipePage';
import type { Recipe } from '../../src/types/recipe';

const SAMPLE_RECIPES: Recipe[] = [
  {
    name: 'Chicken Stir Fry',
    cookTime: '15 min',
    ingredients: [
      { item: 'chicken breast', quantity: '200g' },
      { item: 'soy sauce', quantity: '2 tbsp' },
    ],
    instructions: ['Heat oil in wok.', 'Add chicken and cook 5 min.', 'Add soy sauce and toss.'],
  },
  {
    name: 'A Very Long Recipe Name That Tests Card Heading Overflow Behavior Here',
    cookTime: '30 min',
    ingredients: [
      { item: 'chicken breast', quantity: '300g' },
      { item: 'water', quantity: '1L' },
      { item: 'salt', quantity: '1 tsp' },
      { item: 'pepper', quantity: '0.5 tsp' },
    ],
    instructions: [
      'Bring water to boil.',
      'Add chicken.',
      'Reduce heat.',
      'Simmer 20 min.',
      'Season with salt and pepper.',
    ],
  },
  {
    name: 'Quick Chicken Salad',
    cookTime: '5 min',
    ingredients: [{ item: 'chicken breast', quantity: '150g' }],
    instructions: [
      'Step 1.', 'Step 2.', 'Step 3.', 'Step 4.', 'Step 5.',
      'Step 6.', 'Step 7.', 'Step 8.', 'Step 9.',
    ],
  },
];

function ndjson(recipes: Recipe[]): string {
  return recipes.map(r => JSON.stringify(r)).join('\n');
}

test.describe('ingredient chip input', () => {
  test('submit button is disabled with no chips', async ({ page }) => {
    const recipePage = new RecipePage(page);
    await recipePage.goto();
    await expect(recipePage.submitButton).toBeDisabled();
  });

  test('adds a chip on Enter', async ({ page }) => {
    const recipePage = new RecipePage(page);
    await recipePage.goto();
    await recipePage.addIngredient('chicken breast');
    await expect(recipePage.chip('chicken breast')).toBeVisible();
    await expect(recipePage.submitButton).toBeEnabled();
  });

  test('adds a chip on comma keypress', async ({ page }) => {
    const recipePage = new RecipePage(page);
    await recipePage.goto();
    await recipePage.ingredientInput.fill('soy sauce');
    await page.keyboard.press(',');
    await expect(recipePage.chip('soy sauce')).toBeVisible();
  });

  test('removes a chip via × button', async ({ page }) => {
    const recipePage = new RecipePage(page);
    await recipePage.goto();
    await recipePage.addIngredient('chicken');
    await recipePage.removeButton('chicken').click();
    await expect(recipePage.chip('chicken')).not.toBeVisible();
    await expect(recipePage.submitButton).toBeDisabled();
  });

  test('does not add duplicate chips', async ({ page }) => {
    const recipePage = new RecipePage(page);
    await recipePage.goto();
    await recipePage.addIngredient('chicken');
    await recipePage.addIngredient('chicken');
    await expect(recipePage.chip('chicken')).toHaveCount(1);
  });

  test('does not add empty chips', async ({ page }) => {
    const recipePage = new RecipePage(page);
    await recipePage.goto();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('chip-input-container').locator('[data-testid^="chip-"]')).toHaveCount(0);
  });
});

test.describe('recipe results', () => {
  test('renders 3 recipe cards from mocked NDJSON stream', async ({ page }) => {
    const recipePage = new RecipePage(page);
    await page.route('**/api/recipes', route =>
      route.fulfill({ body: ndjson(SAMPLE_RECIPES), contentType: 'text/plain' })
    );
    await recipePage.goto();
    await recipePage.addIngredient('chicken');
    await recipePage.submitButton.click();

    await expect(recipePage.recipeCards()).toHaveCount(3);
    for (const [index, recipe] of SAMPLE_RECIPES.entries()) {
      const card = recipePage.recipeCards().nth(index);
      await expect(card.getByTestId('recipe-name')).toHaveText(recipe.name);
      await expect(card.getByTestId('recipe-cook-time')).toHaveText(recipe.cookTime);
      await expect(card.getByTestId('recipe-ingredients').locator('li')).toHaveText(
        recipe.ingredients.map(({ quantity, item }) => `${quantity} ${item}`)
      );
      await expect(card.getByTestId('recipe-instructions').locator('li')).toHaveText(recipe.instructions);
    }
  });

  test('shows 3 skeleton cards immediately after submit then replaces with recipe cards', async ({ page }) => {
    const recipePage = new RecipePage(page);
    let resolveRoute!: () => void;
    const holdRoute = new Promise<void>(resolve => { resolveRoute = resolve; });

    await page.route('**/api/recipes', async route => {
      await holdRoute;
      await route.fulfill({ body: ndjson(SAMPLE_RECIPES), contentType: 'text/plain' });
    });

    await recipePage.goto();
    await recipePage.addIngredient('chicken');
    await recipePage.submitButton.click();

    await expect(recipePage.skeletonCards()).toHaveCount(3);
    await expect(recipePage.recipeCards()).toHaveCount(0);

    resolveRoute();

    await expect(recipePage.recipeCards()).toHaveCount(3);
    await expect(recipePage.skeletonCards()).toHaveCount(0);
  });

  test('shows error banner on API 500', async ({ page }) => {
    const recipePage = new RecipePage(page);
    await page.route('**/api/recipes', route =>
      route.fulfill({
        status: 500,
        body: JSON.stringify({ error: 'claude_unavailable' }),
        contentType: 'application/json',
      })
    );
    await recipePage.goto();
    await recipePage.addIngredient('chicken');
    await recipePage.submitButton.click();

    await expect(recipePage.errorBanner).toBeVisible();
    await expect(recipePage.errorBanner).toContainText('unavailable');
    await expect(recipePage.recipeCards()).toHaveCount(0);
  });

  test('clears previous results before showing new ones on re-submit', async ({ page }) => {
    const recipePage = new RecipePage(page);
    await page.route('**/api/recipes', route =>
      route.fulfill({ body: ndjson(SAMPLE_RECIPES), contentType: 'text/plain' })
    );
    await recipePage.goto();
    await recipePage.addIngredient('chicken');
    await recipePage.submitButton.click();
    await expect(recipePage.recipeCards()).toHaveCount(3);

    await page.unroute('**/api/recipes');
    let resolveRoute!: () => void;
    const holdRoute = new Promise<void>(resolve => { resolveRoute = resolve; });
    await page.route('**/api/recipes', async route => {
      await holdRoute;
      await route.fulfill({ body: ndjson(SAMPLE_RECIPES), contentType: 'text/plain' });
    });

    await recipePage.submitButton.click();
    await expect(recipePage.skeletonCards()).toHaveCount(3);
    await expect(recipePage.recipeCards()).toHaveCount(0);

    resolveRoute();
    await expect(recipePage.recipeCards()).toHaveCount(3);
  });

  test('renders card with long recipe name without layout breakage', async ({ page }) => {
    const recipePage = new RecipePage(page);
    await page.route('**/api/recipes', route =>
      route.fulfill({ body: ndjson(SAMPLE_RECIPES), contentType: 'text/plain' })
    );
    await recipePage.goto();
    await recipePage.addIngredient('chicken');
    await recipePage.submitButton.click();

    await expect(recipePage.recipeCards()).toHaveCount(3);
    const secondCard = page.getByTestId('recipe-name').nth(1);
    await expect(secondCard).toBeVisible();
  });

  test('shows error banner when stream is aborted mid-flight', async ({ page }) => {
    const recipePage = new RecipePage(page);
    await page.route('**/api/recipes', route => route.abort());
    await recipePage.goto();
    await recipePage.addIngredient('chicken');
    await recipePage.submitButton.click();

    await expect(recipePage.errorBanner).toBeVisible();
    await expect(recipePage.errorBanner).toContainText('interrupted');
  });

  test('renders card with 9 instructions', async ({ page }) => {
    const recipePage = new RecipePage(page);
    await page.route('**/api/recipes', route =>
      route.fulfill({ body: ndjson(SAMPLE_RECIPES), contentType: 'text/plain' })
    );
    await recipePage.goto();
    await recipePage.addIngredient('chicken');
    await recipePage.submitButton.click();

    await expect(recipePage.recipeCards()).toHaveCount(3);
    const thirdCardInstructions = page.getByTestId('recipe-instructions').nth(2);
    await expect(thirdCardInstructions.locator('li')).toHaveCount(9);
  });
});
