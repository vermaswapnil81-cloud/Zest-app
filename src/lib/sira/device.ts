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
export async function deviceStatus() {
  try {
    const state = await model()?.availability();
    if (state === 'available') return 'ready';
    if (state === 'downloadable' || state === 'downloading') return 'downloadable';
  } catch {}
  return 'unavailable';
}
// Only call from a user gesture after disclosing the download.
export async function prepareModel() {
  const session = await model()?.create();
  if (!session) throw Error('Unavailable');
  session.destroy();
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
