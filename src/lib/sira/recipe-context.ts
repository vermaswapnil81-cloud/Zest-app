import { dishes, scaled } from '@/lib/recipes/catalog';

// Resolve only catalog data here. Clients supply a recipe ID and numeric selectors.
export function recipeContext(id: unknown, servings: number, step: number) {
  const dish = dishes.find((candidate) => candidate.id === id);
  if (!dish) return null;
  const count = Number.isInteger(servings) && servings >= 1 && servings <= 12 ? servings : 2;
  return {
    recipe: dish.title,
    servings: count,
    ingredients: scaled(dish, count),
    steps: dish.steps,
    current: Number.isInteger(step) && step >= 0 ? dish.steps[step] : undefined,
  };
}
