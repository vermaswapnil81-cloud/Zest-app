import { type Dish, scaled } from '../recipes/catalog';

// Nearest-example classification for common kitchen problems, including when offline.
const examples = [
  [
    'salty|oversalted|too much salt|added extra salt',
    'Dilute a sauce with unsalted stock or water, a spoonful at a time. For a dry dish, mix in more unseasoned ingredients. Taste again before seasoning.',
  ],
  [
    'too spicy|too hot chili|chilli heat|too much pepper',
    'Add more of the mild base, then serve with plain rice. For a creamy curry, a little coconut milk can soften the heat if suitable for your diet.',
  ],
  [
    'watery|runny|thin|soupy|thicken sauce|too much water',
    'Simmer uncovered over gentle heat, stirring often. For a vegetable soup or stew, mash a little of the cooked vegetables back in.',
  ],
  [
    'thick|dry|stiff|clumpy|loosen sauce',
    'Turn down the heat. Stir in a spoonful of warm water at a time until the texture loosens, then taste.',
  ],
  [
    'burnt|burning|burned|scorched|sticking to pan',
    'Switch off the heat. Move the unburnt portion to a clean pan without scraping the bottom. Discard charred bits and restart on lower heat.',
  ],
  [
    'sour|acidic|tangy|too much lemon',
    'Add a little more of the unsoured base. Taste, then try a tiny pinch of sugar if the acidity is still sharp.',
  ],
  [
    'bland|no flavor|tasteless|no flavour|boring',
    'Taste a small portion with a few drops of lemon or a pinch of salt. If that helps, adjust the whole dish a little at a time.',
  ],
  [
    'soggy|not crispy|crunchy|crispier',
    'Remove excess moisture first. Use a wide pan, avoid crowding and let the surface brown before turning. Keep sauces separate until serving.',
  ],
  [
    'simmer|simmering',
    'Look for a few small bubbles breaking the surface every second. If the whole surface rolls, turn down the heat.',
  ],
  [
    'saute|sauté',
    'Use a shallow layer of oil over medium heat. Add ingredients in a single layer and move them around frequently so they brown evenly.',
  ],
  [
    'dice|mince|chop|dicing',
    'Use a stable board and curl your fingertips away from the blade. For a dice, cut even strips then cross-cut into cubes. For a mince, chop those cubes finely.',
  ],
  [
    'leftovers|refrigerate|storage|store|reheat',
    'Refrigerate promptly in shallow containers at 4°C or colder. Cool cooked rice within an hour and use within a day. Reheat leftovers to 74°C throughout. Discard food if storage is uncertain.',
  ],
  [
    'undercooked|still hard|raw|not soft',
    'For firm vegetables, add a splash of water, cover and cook on low. Check every couple of minutes with a fork. Don’t taste raw egg or raw flour.',
  ],
];
const tokens = (s: string) =>
  s
    .toLowerCase()
    .match(/[a-zé]+/g)
    ?.filter(
      (t) =>
        ![
          'how',
          'my',
          'a',
          'i',
          'too',
          'is',
          'it',
          'can',
          'of',
          'to',
          'the',
          'in',
          'do',
          'what',
          'not',
          'more',
          'much',
          'extra',
          'added',
          'no',
          'still',
          'make',
          'for',
          'with',
          'and',
          'some',
        ].includes(t),
    ) ?? [];
const training = examples.flatMap(([phrases, answer]) =>
  phrases.split('|').map((p) => ({ words: tokens(p), answer })),
);
const weights = new Map(
  training
    .flatMap((x) => x.words)
    .map((w) => [w, Math.log(training.length / training.filter((x) => x.words.includes(w)).length)]),
);
function nearest(text: string) {
  const words = new Set(tokens(text).filter((w) => weights.has(w)));
  const sum = (a: string[]) => a.reduce((s, w) => s + (weights.get(w) ?? 0) ** 2, 0);
  let best = 0.45,
    result = '';
  for (const item of training) {
    const score =
      sum(item.words.filter((w) => words.has(w))) / Math.sqrt(sum(item.words) * sum([...words]));
    if (score > best) {
      best = score;
      result = item.answer;
    }
  }
  return result;
}
const swaps: Record<string, string> = {
  tahini: 'plain unsweetened yogurt or sunflower seed butter',
  ricotta: 'soft cottage cheese',
  cream: 'unsweetened oat cream',
  chickpeas: 'cooked white beans',
  tofu: 'cooked chickpeas',
  lemon: 'lime',
  lime: 'lemon',
  feta: 'crumbled firm tofu',
  noodles: 'rice noodles cooked per the packet',
  rice: 'cooked quinoa',
  basil: 'parsley',
  ginger: 'a smaller pinch of ground ginger',
  paprika: 'a little ground cumin',
  zucchini: 'yellow squash',
  peanut: 'sunflower seed butter',
  milk: 'unsweetened oat drink',
  maple: 'date syrup',
  miso: 'a small splash of soy sauce to taste',
  garlic: 'finely chopped shallot',
  cilantro: 'parsley',
};
export function localHelp(text: string, d?: Dish, step = 0, servings = 2) {
  const s = text.toLowerCase();
  if (/allerg|safe to eat|expired|spoiled|mold|mould/.test(s))
    return 'I can’t verify food safety or allergens. Check every label and cross-contact risk. If you’re unsure, leave it out and don’t serve it.';
  if (/substitut|instead|swap|replace|without|out of|don.t have|no more|alternative/.test(s)) {
    const key = Object.keys(swaps).find((k) => s.includes(k));
    return key
      ? 'For ' +
          key +
          ', try ' +
          swaps[key] +
          '. Start with a little and adjust to taste. Check labels and dietary restrictions first.'
      : 'Which ingredient is missing? I know swaps for tahini, cream, chickpeas, rice, tofu and more.';
  }
  if (d && /ingredients|how much|how many/.test(s)) {
    const list = scaled(d, servings);
    const matches = list.filter((line) =>
      tokens(s).some((w) => w.length > 2 && line.toLowerCase().includes(w)),
    );
    return 'For ' + servings + ': ' + (matches.length ? matches : list).join(', ') + '.';
  }
  if (d && /how long|time does/.test(s)) return d.minutes + ' minutes in total. ' + d.steps[step];
  const advice = nearest(s);
  if (advice) return advice;
  if (d) return 'Step ' + (step + 1) + ': ' + d.steps[step] + ' ' + d.tip;
  return 'Try asking for a quick dinner, a recipe with chickpeas, or help with something like “My soup is too salty”.';
}
