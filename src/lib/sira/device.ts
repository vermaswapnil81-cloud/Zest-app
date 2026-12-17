import { scaled, type Dish } from '../recipes/catalog';

type BrowserModel = {
  availability: () => Promise<string>;
  create: () => Promise<{
    prompt: (message: string, options: { signal: AbortSignal }) => Promise<string>;
    destroy: () => void;
  }>;
};
function model() {
  return (window as Window & { LanguageModel?: BrowserModel }).LanguageModel;
}
// Only use a model already installed by the browser. Never initiate a download.
export async function hasDeviceModel() {
  try {
    return (await model()?.availability()) === 'available';
  } catch {
    return false;
  }
}
export async function deviceAnswer(
  text: string,
  dish: Dish | undefined,
  step: number,
  servings: number,
  history: { question: string; reply: string }[] = [],
) {
  const session = await model()?.create();
  if (!session) return;
  try {
    const context = dish
      ? JSON.stringify({
          recipe: dish.title,
          ingredients: scaled(dish, servings),
          method: dish.steps,
          current: dish.steps[step],
        })
      : 'No recipe open.';
    return await session.prompt(
      'You are Sira, a cooking companion. Answer culinary questions only in under 80 words. Give practical steps. Do not claim to verify food safety or allergens, or to operate app controls. Recipe context: ' +
        context +
        '\nRecent conversation: ' +
        JSON.stringify(history) +
        '\nQuestion: ' +
        text,
      { signal: AbortSignal.timeout(18000) },
    );
  } finally {
    session.destroy();
  }
}
