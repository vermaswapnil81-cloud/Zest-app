import { type Dish, scaled } from '../recipes/catalog';

// Nearest-example classification for common kitchen problems, including when offline.
export const examples = [
  [
    'grainy|curdled|split sauce|oily separated dressing|emulsify',
    'Remove from the heat. Whisk a spoonful of warm water into a clean bowl with a little of the sauce. Add the rest slowly while whisking. Keep dairy sauces below boiling.',
  ],
  [
    'lumpy|lumps in batter|batter has lumps',
    'For pancakes, small lumps are fine. For a smooth sauce, take it off the heat and whisk in a little liquid. Strain through a sieve if needed.',
  ],
  [
    'sticky noodles|pasta clumped together|unstick spaghetti',
    'Separate gently with tongs and a splash of hot pasta water. Toss straight into the warm sauce so the strands stay separate.',
  ],
  [
    'onion stings|onions making me cry|tear up chopping onions',
    'Chill the onion for 10 minutes first, ventilate the kitchen and use a sharp knife. Leave the root attached until the last cuts.',
  ],
  [
    'al dente|when is pasta done|check pasta doneness',
    'Start testing one minute before the packet time. A strand should be tender with a slight bite in the center and no hard chalky core.',
  ],
  [
    'drain tofu|press tofu|squeeze moisture from tofu',
    'Wrap firm tofu in a clean towel and lay a plate on top for 10 to 15 minutes. Pat the surface dry before cutting. Silken tofu is too delicate for pressing.',
  ],
  [
    'meal prep|prepare in advance|make ahead',
    'Chop sturdy vegetables and mix dressings ahead. Refrigerate separately. Keep leaves, toast and crunchy toppings dry and add them right before serving.',
  ],
  [
    'no blender|blend by hand|no food processor',
    'For soup, cook until fork-tender, then take off the heat. Mash with a potato masher and press through a fine sieve for a smoother result.',
  ],
  [
    'convert teaspoons tablespoons|tsp tbsp|spoon measurements',
    'One standard tablespoon is 3 teaspoons or 15 ml. A teaspoon is 5 ml. For dry ingredients level the spoon with a straight edge.',
  ],
  [
    'wilted lettuce|limp greens|revive herbs',
    'If fresh but limp, soak the leaves in ice water for 5 minutes and dry thoroughly. Discard slimy or spoiled leaves.',
  ],
  [
    'too sweet|too much sugar|sugary',
    'Add unsweetened ingredients to dilute. Try a few drops of lemon on a small portion to balance it before adjusting the whole dish.',
  ],
  [
    'bitter|bitterness',
    'Check for scorched spices first. Transfer the unburnt part without scraping. For naturally bitter greens, try a little olive oil or a squeeze of lemon.',
  ],
  [
    'overcrowded pan|batch frying|what is a single layer',
    'Leave space between pieces so steam can escape. If they overlap, cook half at a time and combine at the end.',
  ],
  [
    'what is medium heat|pan temperature|oil hot enough',
    'Start halfway on the dial. Oil should shimmer slightly and a small piece of vegetable should sizzle gently. Turn down the heat if the oil begins to smoke.',
  ],
  [
    'fold gently|folding mixture',
    'Slide a spatula down the side of the bowl, scoop from underneath, then turn the mixture over itself. Rotate the bowl and repeat just until combined.',
  ],
  [
    'how to zest|grate lemon peel',
    'Wash and dry the citrus. Rub the colored surface lightly against a fine grater, turning the fruit. Stop before the bitter white layer.',
  ],
  [
    'resting|why let it rest|let it sit',
    'Resting lets steam settle and fillings firm up. Set the pan on a heatproof surface and leave the dish undisturbed for the time in the recipe.',
  ],
  [
    'burning oil|grease fire|pan caught fire',
    'Never add water. If safe, turn off the heat and slide a metal lid over the pan. Do not move it. If it is not immediately contained, evacuate and call local emergency services.',
  ],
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
  paneer: 'pressed firm tofu, cubed and lightly browned',
  'kasuri methi': 'a small pinch of ground fenugreek, or simply omit it',
  'garam masala': 'a little ground cumin and coriander with a tiny pinch of cinnamon',
  'ginger-garlic paste': 'equal parts grated ginger and crushed garlic',
  turmeric: 'a pinch of mild curry powder, or leave it out',
  'green peas': 'diced green beans cooked until tender',
  spinach: 'chopped chard leaves, with the tough stems removed',
  tahini: 'unsweetened sunflower seed butter, thinned with water and lemon',
  yogurt: 'plain unsweetened soy yogurt',
  'soy sauce': 'tamari, adjusting for salt',
  'olive oil': 'a neutral cooking oil',
  cumin: 'ground coriander with a pinch of smoked paprika',
  coriander: 'parsley with lemon zest',
  butter: 'olive oil for sautéing',
  onion: 'finely sliced leek',
  bread: 'toasted pita',
  honey: 'maple syrup',
  cashew: 'sunflower seeds',
  cinnamon: 'a small pinch of ground nutmeg',
  parsley: 'fresh dill',
  beans: 'cooked lentils',
  tomato: 'canned tomatoes in cooked sauces',
  potato: 'sweet potato cut into similar pieces',
  cheddar: 'grated mozzarella',
  sesame: 'toasted pumpkin seeds for a crunchy garnish',
  avocado: 'mashed white beans with lemon',
  cornstarch: 'potato starch',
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
  if (/substitut|instead|swap|replace|without|out of|don.t have|no more|alternative|missing/.test(s)) {
    const key = Object.keys(swaps)
      .sort((a, b) => b.length - a.length)
      .find((k) => s.includes(k) || (k.endsWith('s') && s.includes(k.slice(0, -1))));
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
      tokens(s).some(
        (w) =>
          w.length > 2 && !['many', 'need', 'for', 'use'].includes(w) && line.toLowerCase().includes(w),
      ),
    );
    return 'For ' + servings + ': ' + (matches.length ? matches : list).join(', ') + '.';
  }
  if (d && /how long|time does/.test(s)) return d.minutes + ' minutes in total. ' + d.steps[step];
  if (/grease fire|pan (caught|on) fire|burning oil/.test(s))
    return examples.find((e) => e[0].includes('grease fire'))![1];
  const advice = nearest(s);
  if (advice) return advice;
  if (d) return 'Step ' + (step + 1) + ': ' + d.steps[step] + ' ' + d.tip;
  return 'Try asking for a quick dinner, a recipe with chickpeas, or help with something like “My soup is too salty”.';
}
