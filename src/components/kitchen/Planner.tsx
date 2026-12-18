import { useState } from 'react';
import {
  CalendarDays,
  Shuffle,
  ShoppingBasket,
  Sunrise,
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  AudioLines,
} from 'lucide-react';
import { type Dish, photo, scaled } from '@/lib/recipes/catalog';
import { lookup, slots, type Meal } from '@/lib/kitchen';
import { Sheet, useSwipe } from './controls';
import { pantryHits } from '@/lib/sira/match';

export function groceries(lines: string[]) {
  const amounts = new Map<string, number | null>();
  for (const line of lines) {
    const [, number, label] = line.match(/^(\d+(?:\.\d+)?) (.*)$/) ?? [];
    if (number) amounts.set(label, (amounts.get(label) ?? 0) + Number(number));
    else amounts.set(line, null);
  }
  return Array.from(amounts, ([key, value]) => (value === null ? key : value + ' ' + key));
}
const pretty = (s: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(s + 'T12:00:00').toLocaleDateString('en-GB', opts);
const label = (s: string) => pretty(s, { day: 'numeric', month: 'short' });
export function useProposal(
  days: string[],
  meals: Meal[],
  catalog: Dish[],
  pantry: string[],
  update: (meals: Meal[]) => void,
) {
  const [proposed, setProposed] = useState<Meal[] | null>(null);
  const [offset, setOffset] = useState(0);
  const [size, setSize] = useState(2);
  function generate(offset = 0) {
    setOffset(offset);
    const plan: Meal[] = [];
    for (const slot of ['Lunch', 'Dinner']) {
      const options = catalog
        .filter((d) => d.meal === slot)
        .sort((a, b) => pantryHits(b, pantry).length - pantryHits(a, pantry).length);
      if (!options.length) continue;
      for (const [i, day] of days.entries()) {
        if (meals.some((m) => m.date === day && m.slot === slot)) continue;
        const d = options[(i + offset) % options.length];
        plan.push({ id: d.id, slot, date: day, servings: size });
      }
    }
    setProposed(plan.sort((a, b) => a.date.localeCompare(b.date)));
    return plan;
  }
  function commit() {
    if (!proposed?.length) return;
    update([...meals, ...proposed.map((m) => ({ ...m, servings: size }))]);
    setProposed(null);
  }
  return { proposed, setProposed, offset, size, setSize, generate, commit };
}
export function mealGroceries(items: Meal[]) {
  return groceries(items.flatMap((m) => scaled(lookup(m.id)!, m.servings)));
}

type Props = {
  days: string[];
  date: string;
  today: string;
  changeWeek: (n: number) => void;
  setDate: (s: string) => void;
  meals: Meal[];
  proposal: ReturnType<typeof useProposal>;
  update: (plan: Meal[]) => void;
  add: (slot: string) => void;
  open: (d: Dish, n: number) => void;
  shop: (list: string[]) => void;
  limited: boolean;
};
export function Planner({
  days,
  date,
  today,
  changeWeek,
  setDate,
  meals,
  proposal,
  update,
  add,
  open,
  shop,
  limited,
}: Props) {
  const { proposed, setProposed, offset, size, setSize, generate, commit } = proposal;
  const buy = (items: Meal[]) => shop(mealGroceries(items));
  const swipe = useSwipe(changeWeek);
  const week = meals.filter((m) => days.includes(m.date)),
    selected = week.filter((m) => m.date === date);
  return (
    <div className="planner stack">
      <div className="between">
        <button className="circle" aria-label="Previous week" onClick={() => changeWeek(-1)}>
          <ChevronLeft />
        </button>
        <button className="weekLabel" onClick={() => changeWeek(0)}>
          {label(days[0])} – {label(days[6])}
          <small>{days.includes(today) ? 'This week' : 'Back to today'}</small>
        </button>
        <button className="circle" aria-label="Next week" onClick={() => changeWeek(1)}>
          <ChevronRight />
        </button>
      </div>
      <div className="week" {...swipe}>
        {days.map((s) => (
          <button key={s} aria-label={label(s)} aria-pressed={s === date} onClick={() => setDate(s)}>
            {pretty(s, { weekday: 'short' })}
            <strong>{Number(s.slice(-2))}</strong>
            {week.some((m) => m.date === s) && <i />}
          </button>
        ))}
      </div>
      {!limited && (
        <button className="planBanner" onClick={() => generate()}>
          <AudioLines />
          <span>
            Plan my week with Sira<small>Fill open lunch and dinner slots.</small>
          </span>
        </button>
      )}
      <div className="between">
        <h2>
          {date === today ? 'Today · ' : ''}
          {label(date)}
        </h2>
        <span>{selected.length} of 3 planned</span>
      </div>
      <div className="mealSlots">
        {slots.map((slot, i) => {
          const m = selected.find((a) => a.slot === slot),
            dish = m && lookup(m.id),
            Icon = [Sunrise, Sun, Moon][i];
          return (
            <section key={slot} className={'slot ' + (dish ? 'filled' : '')}>
              <div className="between">
                <b className="row">
                  <Icon />
                  {slot}
                </b>
                {m && (
                  <button
                    aria-label={'Remove ' + slot}
                    onClick={() => update(meals.filter((a) => a !== m))}
                  >
                    <Trash2 />
                  </button>
                )}
              </div>
              {m && dish ? (
                <button className="line" onClick={() => open(dish, m.servings)}>
                  <img alt="" src={photo(dish)} />
                  <span>
                    {dish.title}
                    <small>
                      {m.servings} servings · {dish.minutes} min
                    </small>
                  </span>
                </button>
              ) : (
                <button className="text" aria-label={'Add ' + slot} onClick={() => add(slot)}>
                  <Plus />
                  Add a dish
                </button>
              )}
            </section>
          );
        })}
      </div>
      {selected.length > 0 && (
        <button className="pill" onClick={() => buy(selected)}>
          <ShoppingBasket />
          Shop this day
        </button>
      )}
      <div className="between">
        <h2>This week</h2>
        <small>{week.length} of 21 planned</small>
      </div>
      {week.length ? (
        <>
          <div className="weekStrip">
            {[...week]
              .sort((a, b) => a.date.localeCompare(b.date))
              .map((m) => (
                <button key={m.date + m.slot} onClick={() => setDate(m.date)}>
                  <img alt="" src={photo(lookup(m.id)!)} />
                  {label(m.date)}
                  <small>{m.slot}</small>
                </button>
              ))}
          </div>
          <button className="primary" onClick={() => buy(week)}>
            <ShoppingBasket />
            Shop this week
          </button>
        </>
      ) : (
        <p className="panel">
          Add a dish to a day or let Sira plan the week. Your meals will appear here.
        </p>
      )}
      {proposed && (
        <Sheet title="Plan my week" close={() => setProposed(null)}>
          {proposed.length ? (
            <>
              <p>Review {proposed.length} new meals. Your existing plans will stay in place.</p>
              <div className="between">
                <label>
                  Servings{' '}
                  <select value={size} onChange={(e) => setSize(Number(e.target.value))}>
                    {Array.from({ length: 12 }, (_, i) => (
                      <option key={i}>{i + 1}</option>
                    ))}
                  </select>
                </label>
                <button className="pill" onClick={() => generate(offset + 1)}>
                  <Shuffle />
                  Shuffle
                </button>
              </div>
              <div className="reviewMeals">
                {proposed.map((m) => (
                  <div className="line" key={m.date + m.slot}>
                    <img alt="" src={photo(lookup(m.id)!)} />
                    <span>
                      <small>
                        {label(m.date)} · {m.slot}
                      </small>
                      {lookup(m.id)?.title}
                    </span>
                  </div>
                ))}
              </div>
              <button className="primary" onClick={commit}>
                <CalendarDays />
                Add {proposed.length} meals
              </button>
            </>
          ) : (
            <p>No more matching meals to add this week.</p>
          )}
        </Sheet>
      )}
    </div>
  );
}
