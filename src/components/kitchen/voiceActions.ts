import { day, lookup, toggle, type Pantry } from '@/lib/kitchen';
import { scaled, type Dish } from '@/lib/recipes/catalog';
import { portions } from '@/lib/sira/match';
import { mealGroceries, type useProposal } from './Planner';

export const voiceExamples = [
  ['Discover', 'Search for noodles', 'Show quick recipes', 'Open the second one', 'Another option'],
  [
    'Prepare',
    'Set servings to four',
    'Read ingredients',
    'Check paneer',
    'Add unchecked to shopping list',
  ],
  [
    'Cook',
    'Start cooking',
    'Next step',
    'What should it look like?',
    'Repeat',
    'I’m stuck',
    'Set a two minute timer',
    'How much time is left?',
    'Finish cooking',
  ],
  ['Plan', 'Plan my week', 'Shuffle', 'Confirm plan', 'Show Monday', 'Add breakfast', 'Shop this week'],
  [
    'Organize',
    'Open saved recipes',
    'Add rice to my pantry',
    'Find recipes from my pantry',
    'Check rice',
    'Move purchased to pantry',
  ],
  ['Navigate', 'Go home', 'Open profile', 'Update preferences', 'Go back', 'Resume cooking', 'Mute'],
];
export function position(text: string) {
  const s = text
    .replace(
      /^(?:(?:open|choose|try|pick|show|select|read|go to) )?(?:the )?(?:recipe |number |option |step |item )?/,
      '',
    )
    .replace(/ (?:one|recipe|option|item)$/, '');
  const i = [
    'one',
    'two',
    'three',
    'four',
    'five',
    'six',
    'seven',
    'eight',
    'nine',
    'ten',
    'eleven',
    'twelve',
  ].indexOf(s);
  if (i >= 0) return i;
  if (/^\d{1,2}$/.test(s)) return Number(s) - 1;
  return [
    'first',
    'second',
    'third',
    'fourth',
    'fifth',
    'sixth',
    'seventh',
    'eighth',
    'ninth',
    'tenth',
  ].indexOf(s);
}
export function describeChoices(items: Dish[]) {
  if (!items.length) return 'No matches. Try a different ingredient or clear filters.';
  return (
    items
      .slice(0, 3)
      .map((d, i) => i + 1 + ', ' + d.title)
      .join('. ') + '. Say the name or number.'
  );
}
export function bought(data: Pantry) {
  return {
    pantry: Array.from(
      new Set([
        ...data.pantry,
        ...data.checked.map((i) => i.replace(/^\d+(?:\.\d+)?\s+(?:(?:g|ml|tbsp|tsp)\s+)?/i, '')),
      ]),
    ),
    shopping: data.shopping.filter((i) => !data.checked.includes(i)),
    checked: [],
  };
}
type ListContext = {
  data: Pantry;
  update: (patch: Partial<Pantry>) => void;
  dish?: Dish;
  prep: string[];
  setPrep: (p: string[]) => void;
  shop: (items: string[]) => void;
  servings: number;
  pantry: boolean;
};
export function listVoice(
  s: string,
  { data, update, dish, prep, setPrep, shop, servings, pantry }: ListContext,
) {
  if (/^(read|list|what.s (?:on|in)|what is (?:on|in)) (?:my |the )?(shopping list|pantry)$/.test(s)) {
    const list = s.includes('pantry') ? data.pantry : data.shopping;
    return list.length ? list.join(', ') + '.' : 'Your list is empty.';
  }
  if (/^(move|add) (?:the )?(?:purchased|checked)(?: items)? to (?:my )?pantry$/.test(s)) {
    if (!data.checked.length) return 'Check off your purchases first.';
    update(bought(data));
    return 'Moved your purchases to the pantry.';
  }
  if (/^(clear|remove) (purchased|checked)( items)?$/.test(s)) {
    update({ shopping: data.shopping.filter((i) => !data.checked.includes(i)), checked: [] });
    return 'Cleared purchased items.';
  }
  if (dish && /^add (?:the )?unchecked(?: ingredients)?(?: to (?:my )?shopping list)?$/.test(s)) {
    const remaining = scaled(dish, servings).filter((_, i) => !prep.includes(dish.ingredients[i]));
    if (remaining.length) shop(remaining);
    return remaining.length
      ? 'Added unchecked ingredients to your shopping list.'
      : 'You’ve already checked every ingredient.';
  }
  const check = s.match(
    /^(check off|check|uncheck|mark|remove|delete) (.+?)(?: as (?:bought|purchased|done))?(?: from (?:my |the )?(pantry|shopping list))?$/,
  );
  if (
    !check ||
    /^(timer|mic|microphone|my microphone|saved|recipe|breakfast|lunch|dinner)$/.test(check[2])
  )
    return;
  const [, verb, name, dest] = check;
  const remove = verb === 'remove' || verb === 'delete';
  if (remove && !dest && dish) return;
  const ingredients = !remove && dish;
  const field = dest === 'pantry' || (!dest && pantry && remove) ? 'pantry' : 'shopping';
  const lines = ingredients ? ingredients.ingredients : data[field];
  const checked = ingredients ? prep : data.checked;
  if (name === 'all' && !remove) {
    const next = verb === 'uncheck' ? [] : lines.slice();
    if (ingredients) setPrep(next);
    else update({ checked: next });
    return next.length ? 'Checked all items.' : 'All items unchecked.';
  }
  const i = position(name);
  const choices = lines.filter((item, index) =>
    i >= 0 ? i === index : item.toLowerCase().includes(name),
  );
  if (choices.length !== 1)
    return choices.length ? 'Several items match. Say the item number.' : 'I couldn’t find that item.';
  const item = choices[0];
  if (remove) {
    update({
      [field]: lines.filter((line) => line !== item),
      ...(field === 'shopping' ? { checked: data.checked.filter((v) => v !== item) } : {}),
    });
    return 'Removed ' + item + '.';
  }
  if (checked.includes(item) === (verb === 'uncheck')) {
    const next = toggle(checked, item);
    if (ingredients) setPrep(next);
    else update({ checked: next });
  }
  return (verb === 'uncheck' ? 'Unchecked ' : 'Checked ') + item + '.';
}
type PlanContext = {
  data: Pantry;
  update: (patch: Partial<Pantry>) => void;
  proposal: ReturnType<typeof useProposal>;
  days: string[];
  date: string;
  show: () => void;
  pick: (date: string) => void;
  open: (dish: Dish, n: number) => void;
  shop: (items: string[]) => void;
  onPlan: boolean;
};
export function planVoice(
  s: string,
  { data, update, proposal, days, date, show, pick, open, shop, onPlan }: PlanContext,
) {
  const week = data.plan.filter((m) => days.includes(m.date));
  const selected = week.filter((m) => m.date === date);
  const { proposed, generate, commit, setProposed, setSize, offset } = proposal;
  const preview = (shuffle = false) => {
    const meals = generate(shuffle ? offset + 1 : 0);
    return !meals.length
      ? 'No more matching meals to add this week. Say close.'
      : meals.length +
          ' meals proposed. Starting with ' +
          meals
            .slice(0, 2)
            .map((m) => lookup(m.id)?.title)
            .join(' and ') +
          '. Say shuffle, confirm plan, or cancel.';
  };
  if (
    /^(?:plan|generate|create|make) (?:a |my |the |this )?(?:week|weekly plan|weekly meal plan|meal plan)(?: with sira)?$/.test(
      s,
    )
  ) {
    show();
    return preview();
  }
  if (proposed) {
    if (
      /^(yes|confirm|save|accept|add|approve)(?: (?:the |my )?(?:plan|meals|week|\d+ meals))?$/.test(s)
    ) {
      commit();
      setProposed(null);
      return 'Added ' + proposed.length + ' meals to your plan.';
    }
    if (/^(shuffle|try again|another plan|shuffle meals)$/.test(s)) return preview(true);
    if (/^(no|cancel|close|discard|previous|back)( plan)?$/.test(s)) {
      setProposed(null);
      return 'Kept your original plan.';
    }
    const n = portions(s);
    if (n) {
      setSize(n);
      return 'Planning for ' + n + '. Say confirm plan to save.';
    }
    if (/^(read|list|review)( the| my)? (plan|meals|week)$/.test(s))
      return proposed.map((m) => m.slot + ', ' + lookup(m.id)?.title).join('. ');
    return 'Say confirm plan, shuffle, servings for four, or cancel.';
  }
  if (/^(shop|buy groceries for) (?:my |the |this )?(week|day|today)$/.test(s)) {
    const meals = s.endsWith('week')
      ? week
      : s.endsWith('today')
        ? data.plan.filter((m) => m.date === day())
        : selected;
    if (!meals.length) return 'No meals planned for that time yet.';
    shop(mealGroceries(meals));
    return 'Added groceries for ' + meals.length + ' meals.';
  }
  if (!onPlan) return;
  if (/^(?:read|list|review)(?: the| my)? (?:plan|meals|week)$/.test(s)) {
    return week.length
      ? week
          .slice()
          .sort((a, b) => a.date.localeCompare(b.date))
          .map(
            (m) =>
              new Date(m.date + 'T12:00:00').toLocaleDateString('en', { weekday: 'long' }) +
              ' ' +
              m.slot +
              ', ' +
              lookup(m.id)?.title,
          )
          .join('. ')
      : 'No meals planned yet.';
  }
  const when = s.match(
    /^(?:show |go to |select |open )?(today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday)$/,
  )?.[1];
  if (when) {
    const target =
      when === 'today'
        ? day()
        : when === 'tomorrow'
          ? day(1)
          : days['monday tuesday wednesday thursday friday saturday sunday'.split(' ').indexOf(when)];
    pick(target);
    const meals = data.plan.filter((m) => m.date === target);
    return (
      when +
      '. ' +
      (meals.map((m) => m.slot + ', ' + lookup(m.id)?.title).join('. ') || 'No meals planned yet.')
    );
  }
  const slot = s.match(
    /^(open|show|remove|read|what.s for|what is for) (?:my )?(breakfast|lunch|dinner)$/,
  );
  if (slot) {
    const meal = selected.find((m) => m.slot.toLowerCase() === slot[2]);
    if (!meal) return 'No ' + slot[2] + ' planned.';
    if (slot[1] === 'remove') {
      update({ plan: data.plan.filter((m) => m !== meal) });
      return 'Removed ' + meal.slot + '.';
    }
    const dish = lookup(meal.id)!;
    open(dish, meal.servings);
    return dish.title + '. Say start cooking.';
  }
}
