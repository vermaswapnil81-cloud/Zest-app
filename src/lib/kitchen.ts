import { dishes } from './recipes/catalog';
export type Meal = { id: string; date: string; slot: string; servings: number };
export type Pantry = {
  progress?: { id: string; n: number; step: number } | null;
  saved: string[];
  cooked: string[];
  plan: Meal[];
  shopping: string[];
  checked: string[];
  pantry: string[];
  name: string;
  vegan: boolean;
};
export const empty: Pantry = {
  saved: [],
  cooked: [],
  plan: [],
  shopping: [],
  checked: [],
  pantry: [],
  name: '',
  vegan: false,
};
export const lookup = (id: string) => dishes.find((d) => d.id === id);
export const slots = ['Breakfast', 'Lunch', 'Dinner'];
export function valid(x: Pantry) {
  const list = (v: string[]) =>
    Array.isArray(v) && v.every((i) => typeof i === 'string' && i.length <= 140);
  return (
    !!x &&
    (x.progress == null ||
      (Number.isInteger(x.progress.step) &&
        !!lookup(x.progress.id)?.steps[x.progress.step] &&
        Number.isInteger(x.progress.n) &&
        x.progress.n >= 1 &&
        x.progress.n <= 12)) &&
    typeof x.name === 'string' &&
    typeof x.vegan === 'boolean' &&
    [x.shopping, x.checked, x.pantry, x.saved, x.cooked].every(list) &&
    [...x.saved, ...x.cooked].every(lookup) &&
    Array.isArray(x.plan) &&
    x.plan.every(
      (m) =>
        m &&
        lookup(m.id) &&
        /^\d{4}-\d\d-\d\d$/.test(m.date) &&
        slots.includes(m.slot) &&
        Number.isInteger(m.servings) &&
        m.servings > 0 &&
        m.servings <= 12,
    )
  );
}
export function day(n = 0) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}
export const toggle = (items: string[], item: string) =>
  items.includes(item) ? items.filter((i) => i !== item) : [item, ...items];
