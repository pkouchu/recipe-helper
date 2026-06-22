import type { Page, Locator } from '@playwright/test';

export class RecipePage {
  readonly page: Page;
  readonly ingredientInput: Locator;
  readonly submitButton: Locator;
  readonly errorBanner: Locator;

  constructor(page: Page) {
    this.page = page;
    this.ingredientInput = page.getByTestId('ingredient-input');
    this.submitButton = page.getByTestId('get-recipes-button');
    this.errorBanner = page.getByTestId('error-banner');
  }

  async goto() {
    await this.page.goto('/');
  }

  async addIngredient(ingredient: string) {
    await this.ingredientInput.fill(ingredient);
    await this.page.keyboard.press('Enter');
  }

  chip(name: string): Locator {
    return this.page.getByTestId(`chip-${name}`);
  }

  removeButton(name: string): Locator {
    return this.page.getByTestId(`remove-${name}`);
  }

  recipeCards(): Locator {
    return this.page.getByTestId('recipe-card');
  }

  skeletonCards(): Locator {
    return this.page.getByTestId('recipe-card-skeleton');
  }
}
