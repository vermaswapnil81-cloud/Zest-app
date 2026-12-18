import type Search from 'mini-semantic-search';
import { dishes, type Dish } from '../recipes/catalog';
import { examples, localHelp } from './cook';

async function makeIndex() {
  const { default: MiniSearch } = await import('mini-semantic-search');
  const model = await MiniSearch.create({ fields: ['phrases'], searchOptions: { keywordWeight: 0.25 } });
  model.addAll([
    ...examples.map(([phrase], i) => ({ id: 'help' + i, phrases: phrase.split('|') })),
    ...dishes.map((d) => ({
      id: d.id,
      phrases: [d.title, d.summary, d.ingredients.join(' '), d.meal + ' ' + d.diet],
    })),
  ]);
  return model;
}
let index: Promise<Search | null> | undefined;
export function getIndex() {
  return (index ??= makeIndex().catch(() => null));
}
const aliases: Record<string, string> = {
  garbanzo: 'chickpea',
  courgette: 'zucchini',
  capsicum: 'pepper',
  curd: 'yogurt',
  yoghurt: 'yogurt',
  supper: 'dinner',
  brunch: 'breakfast',
  cilantro: 'coriander',
  aubergine: 'eggplant',
};
const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[a-z]+/g, (word) => aliases[word] || word)
    .replace(/ies\b/g, 'y')
    .replace(/oes\b/g, 'o')
    .replace(/s\b/g, '');
const words = (s: string) => normalize(s).match(/[a-z]{3,}/g) ?? [];
export function matches(d: Dish, q: string) {
  const haystack = normalize([d.title, d.meal, d.diet, ...d.ingredients].join(' '));
  return normalize(q)
    .trim()
    .split(/[,\s]+/)
    .every((w) => haystack.includes(w));
}
export function pantryHits(d: Dish, items: string[]) {
  return items.filter((item) =>
    d.ingredients.some(
      (line) => words(item).length && words(item).every((w) => normalize(line).includes(w)),
    ),
  );
}
export function portions(s: string) {
  const match = s
    .replace(/(?:set |change )?(?:servings|portions) (?:to |for )?/, 'for ')
    .replace(
      /(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve) (?:people|servings|portions)/,
      'for $1',
    )
    .match(
      /(?:for|serve|serves|serving)\s+(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b|(\d+)\s*(?:people|servings|portions)/i,
    );
  const value = match?.[1] ?? match?.[2] ?? '';
  const n =
    Number(value) ||
    'zero one two three four five six seven eight nine ten eleven twelve'
      .split(' ')
      .indexOf(value.toLowerCase());
  return n >= 1 && n <= 12 ? n : undefined;
}
export const other = /\b(another|different|something else|more options|what else|other recipe)\b/;
export const safety =
  /allerg|safe to eat|expired|spoiled|mold|mould|grease fire|pan (caught|on) fire|burning oil/;
export const swapping =
  /substitut|instead|swap|replace|without|out of|don.t have|no more|alternative|missing/;
const ingredientWords = new Set(dishes.flatMap((d) => d.ingredients.flatMap(words)));
const units = new Set([
  'tbsp',
  'tsp',
  'and',
  'with',
  'for',
  'small',
  'medium',
  'large',
  'fresh',
  'cooked',
  'hot',
  'dry',
  'cold',
  'ground',
  'chopped',
  'minced',
  'diced',
  'sliced',
  'soft',
  'hard',
  'warm',
  'taste',
  'plain',
  'thin',
  'sweet',
  'red',
  'white',
  'black',
  'green',
  'golden',
  'whole',
  'can',
  'drained',
  'finely',
  'light',
  'firm',
  'extra',
  'ripe',
  'squeeze',
  'slice',
  'cut',
  'optional',
  'pinch',
  'free',
  'minute',
  'about',
]);
const ingredientsFor = (d: Dish) => new Set(words([d.title, ...d.ingredients].join(' ')));
export function recommend(s: string, choices: Dish[], pantry: string[], model: Search | null) {
  const meal = ['breakfast', 'lunch', 'dinner'].find((m) => normalize(s).includes(m));
  const time = s.match(/(\d+)\s*(?:minutes?|mins?)\b/);
  const max = time ? Number(time[1]) : /quick|fast|easy/.test(s) ? 20 : Infinity;
  const usePantry = /pantry|what i have|on hand/.test(s);
  const ignore =
    'and are cook got get have the for make something serve dinner lunch breakfast want can could should would what with from today quick need like only some recipe meal idea fast easy minute vegan vegetarian under two three four five six seven eight nine ten anyone people please give suggest looking tonight'.split(
      ' ',
    );
  const [request, avoid = ''] = s.split(/\b(?:without|no|avoid|excluding)\b/);
  const terms = words(request).filter((w) => !ignore.includes(w));
  const wanted = terms.filter((w) => ingredientWords.has(w) && !units.has(w));
  const exclude = words(avoid).filter((w) => ingredientWords.has(w) && !units.has(w));
  const semantic = new Map(model?.search(s).map((r) => [r.id, r.score]));
  const ranked = choices
    .filter(
      (d) =>
        (!meal || meal === d.meal.toLowerCase()) &&
        d.minutes <= max &&
        (!wanted.length || wanted.some((w) => ingredientsFor(d).has(w))) &&
        !exclude.some((w) => ingredientsFor(d).has(w)) &&
        (!/vegan/.test(s) || d.diet === 'Vegan') &&
        (!/vegetarian/.test(s) || d.diet !== 'Egg'),
    )
    .map((d) => {
      const hits = terms.filter((w) => matches(d, w)).length;
      const title = terms.filter((w) => normalize(d.title).includes(w)).length;
      const stock = pantryHits(d, pantry).length;
      const similarity = semantic.get(d.id) ?? 0;
      const score =
        hits +
        title * 1.5 +
        similarity +
        (usePantry ? stock * 3 : 0) -
        (max < Infinity ? d.minutes / 100 : 0);
      return {
        d,
        score,
        ok: usePantry
          ? stock > 0
          : hits > 0 ||
            similarity > 0.26 ||
            !!meal ||
            isFinite(max) ||
            /vegan|vegetarian|surprise me|recommend|what (can|should) (we|i) cook/.test(s),
      };
    })
    .filter((x) => x.ok)
    .sort((a, b) => b.score - a.score);
  return ranked.map((x) => x.d);
}
export function guide(s: string, d: Dish | undefined, step: number, n: number, model: Search | null) {
  const fallback = localHelp(s, d, step, n);
  if (safety.test(s) || swapping.test(s) || /how much|how many|ingredients|how long|time does/.test(s))
    return fallback;
  if (d && /this step|stuck|help me|explain|what now|what do i do/.test(s)) {
    const instruction = d.steps[step];
    if (d.id === 'butter-paneer') {
      const tips = [
        'If the blades catch, stop the motor and add a spoonful of water. Without a blender, finely grate the tomatoes and onion into a bowl.',
        'Keep stirring. Look for small bubbles in the butter and a fragrant smell. Lower the heat if the garlic starts browning.',
        'A simmer looks like slow bubbles breaking at the surface. Keep the pan partly covered if the sauce splatters. Add a spoonful of water if it sticks.',
        'Turn the heat down and mix a spoonful of warm gravy into the cream first. Stir it in gently. Avoid boiling so the sauce stays smooth and the paneer stays tender.',
        'Rub the dried leaves between clean palms to release their aroma. Taste before adding more salt.',
      ];
      return 'Step ' + (step + 1) + ' · ' + instruction + ' ' + tips[step];
    }
    const technique = examples.find(([k]) =>
      k
        .split('|')
        .some(
          (t) =>
            [
              'simmer',
              'dice',
              'mince',
              'chop',
              'sauté',
              'saute',
              'zest',
              'fold gently',
              'al dente',
              'what is a single layer',
            ].includes(t) && instruction.toLowerCase().includes(t.replace('what is a ', '')),
        ),
    );
    return (
      'Step ' +
      (step + 1) +
      ' · ' +
      instruction +
      ' ' +
      (instruction.includes('single layer') ? d.tip : (technique?.[1] ?? d.tip))
    );
  }
  if (!fallback.startsWith('Step ') && !fallback.startsWith('Try asking')) return fallback;
  const result = model?.search(s, { filter: (x) => String(x.id).startsWith('help') })[0];
  if (result && result.score > 0.34) return examples[Number(result.id.slice(4))][1];
  if (d && /tips?|trick|advice/.test(s)) return d.tip;
  if (d && /what.*next/.test(s)) return d.steps[step + 1] || 'This is the last step. ' + d.tip;
  return d
    ? 'I’m unsure about that one. I can walk you through step ' +
        (step + 1) +
        ', suggest a swap or help fix the texture.'
    : fallback;
}
