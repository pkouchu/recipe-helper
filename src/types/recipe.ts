export type Ingredient = {
  item: string;
  quantity: string;
};

export type Recipe = {
  name: string;
  cookTime: string;
  ingredients: Ingredient[];
  instructions: string[];
};

export type ApiError = {
  error: 'empty_ingredients' | 'claude_unavailable' | 'stream_error';
};
