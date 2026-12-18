import type { Preferences } from '../onboarding';
import type { Dish } from './catalog';

// These are ingredient matches, never a guarantee about allergens or cross-contact.
const families = [
  [
    'milk',
    'dairy',
    'lactose',
    'paneer',
    'cream',
    'cheese',
    'yogurt',
    'yoghurt',
    'curd',
    'halloumi',
    'ricotta',
    'feta',
    'ghee',
    'butter',
    'whey',
    'दूध',
    'डेयरी',
  ],
  [
    'nut',
    'tree nut',
    'peanut',
    'groundnut',
    'almond',
    'cashew',
    'pecan',
    'walnut',
    'hazelnut',
    'pistachio',
    'मूंगफली',
  ],
  [
    'wheat',
    'gluten',
    'flour',
    'bread',
    'sourdough',
    'noodle',
    'pasta',
    'spaghetti',
    'tortilla',
    'oat',
    'गेहूं',
  ],
  ['soy', 'soya', 'tofu', 'miso', 'edamame', 'soybean', 'सोया'],
  ['sesame', 'tahini', 'til', 'तिल'],
  ['egg', 'anda', 'अंडा', 'अंडे'],
  ['onion', 'shallot', 'प्याज', 'प्याज़'],
  ['garlic', 'लहसुन'],
  ['chickpea', 'garbanzo', 'hummus', 'chana'],
  ['chili', 'chilli', 'chile'],
  ['coriander', 'cilantro'],
  ['bell pepper', 'capsicum'],
  ['mushroom', 'मशरूम'],
  ['tomato', 'टमाटर'],
  ['paneer', 'पनीर'],
  ['spinach', 'palak', 'पालक'],
];
const clean = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[^\p{L}\p{M}]+/gu, ' ')
    .replace(/ies\b/g, 'y')
    .replace(/oes\b/g, 'o')
    .replace(/s\b/g, '')
    .trim();
const has = (line: string, word: string) => (' ' + line + ' ').includes(' ' + word + ' ');
const stop = new Set(
  'i am m allergic allergy allergie have to no avoid don t eat like prefer cannot can not use want nothing none anything and also or any of the with without food ingredient please sure intolerant intolerance free all known special restriction'.split(
    ' ',
  ),
);
export function filterRecipes(dishes: Dish[], prefs: Preferences | null | undefined, vegan: boolean) {
  const restrictions = new Set<string>();
  const unknown: string[] = [];
  const lines = dishes.map((d) =>
    clean(
      [d.title, d.allergens, ...d.ingredients]
        .join(' ')
        .replace(/peanut butter/gi, 'peanut spread')
        .replace(/coconut milk/gi, 'coconut drink'),
    ),
  );
  for (const [input, allergy] of [
    [prefs?.allergies, true],
    [prefs?.exclusions, false],
  ] as const) {
    const tokens = clean(input || '')
      .split(' ')
      .filter((t) => t && !stop.has(t));
    for (const word of tokens) {
      // Specific dislikes (e.g. paneer) should not rule out every milk product.
      const group = families.find(
        (f) =>
          f.includes(word) &&
          (allergy ||
            f[0] === word ||
            ['nuts', 'nut', 'dairy', 'gluten', 'soya', 'lactose', 'groundnut'].includes(word) ||
            /[^a-z]/.test(word)),
      );
      const variants = group ?? [word];
      if (!variants.some((v) => lines.some((line) => has(line, v)))) unknown.push(word);
      for (const v of variants) restrictions.add(v);
    }
  }
  const catalog = dishes.filter((d, i) => {
    if ((vegan || prefs?.diet === 'vegan') && d.diet !== 'Vegan') return false;
    if (prefs?.diet === 'vegetarian' && d.diet === 'Egg') return false;
    return !Array.from(restrictions).some((word) => has(lines[i], word));
  });
  return {
    catalog,
    unknown: [...new Set(unknown)],
    check: !!prefs && (prefs.allergyStatus !== 'none' || restrictions.size > 0),
  };
}
