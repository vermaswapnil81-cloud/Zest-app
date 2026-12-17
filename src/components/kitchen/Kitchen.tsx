'use client';
import { useState, useEffect, useRef } from 'react';
import {
  AudioLines,
  Compass,
  CalendarDays,
  CookingPot,
  Bookmark,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
  ArrowLeft,
  ArrowUp,
  Clock3,
  Users,
  Mic,
  MicOff,
  Search,
  Plus,
  Minus,
  Check,
  ShoppingBasket,
  Timer,
  Volume2,
  X,
  Sparkles,
  UserRound,
  Leaf,
  ChefHat,
  SlidersHorizontal,
  Trash2,
  CalendarPlus,
  Sun,
  Flame,
} from 'lucide-react';
import { dishes, scaled, photo, type Dish } from '@/lib/recipes/catalog';
import { lookup, slots, empty, day, valid, toggle, type Pantry, type Meal } from '@/lib/kitchen';
import { signOut } from '@/app/auth/actions';
import { syncKitchen } from '@/app/home/actions';
import { type Preferences } from '@/lib/onboarding';
import { voiceLabels } from '@/lib/voice-state';
import { homeIntent, greeting, type HomeTab } from '@/lib/sira/home-intent';
import { deviceAnswer, hasDeviceModel } from '@/lib/sira/device';
import { localHelp } from '@/lib/sira/cook';
import { useHomeVoice } from '../sira/useHomeVoice';
import { RealtimePilot } from '../sira/RealtimePilot';
import { BrandLogo } from '../auth/BrandLogo';
import { Sheet, useSwipe, Orb, useTimer } from './controls';

const tabs = [
  ['sira', 'Sira', AudioLines],
  ['explore', 'Explore', Compass],
  ['meal-plan', 'Meal Plan', CalendarDays],
  ['kitchen', 'My Kitchen', CookingPot],
] as const;
const sections = ['Saved', 'Shopping list', 'Pantry', 'Cooked'];
const filters = ['All', '20 min or less', 'Vegan', ...slots];
type Props = {
  canSignIn: boolean;
  userId?: string;
  name?: string;
  liveEnabled?: boolean;
  preferences?: Preferences | null;
  initial?: Pantry;
  sync?: boolean;
};
type Modal =
  | 'Profile'
  | 'Ask Sira'
  | 'Plan a meal'
  | 'Add a recipe'
  | 'Voice companion'
  | 'Enable voice'
  | 'Set timer'
  | 'Meal complete'
  | 'Filters'
  | '';
const dateLabel = (s: string) =>
  new Date(s + 'T12:00:00').toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
const matches = (d: Dish, q: string) =>
  (d.title + ' ' + d.ingredients.join(' ') + ' ' + d.meal + ' ' + d.diet)
    .toLowerCase()
    .includes(q.trim().toLowerCase());
export function Kitchen({ canSignIn, userId, name, liveEnabled, preferences, initial, sync }: Props) {
  const key = 'zest-v1-' + (userId || 'guest');
  const [data, setData] = useState<Pantry>(initial && valid(initial) ? initial : empty);
  const [status, setStatus] = useState(sync ? 'Account storage' : 'Saved on this device');
  const queue = useRef(Promise.resolve());
  const [tab, setTab] = useState<HomeTab>('sira'),
    [section, setSection] = useState(0),
    [modal, setModal] = useState<Modal>(''),
    [hour, setHour] = useState(12);
  const [index, setIndex] = useState(0),
    [dish, setDish] = useState<Dish>(),
    [step, setStep] = useState(-1),
    [servings, setServings] = useState(2),
    [prep, setPrep] = useState<string[]>([]);
  const [query, setQuery] = useState(''),
    [filter, setFilter] = useState('All'),
    [sort, setSort] = useState(false),
    [stocks, setStocks] = useState(false);
  const [date, setDate] = useState(''),
    [slot, setSlot] = useState('Dinner'),
    [week, setWeek] = useState(0);
  const [draft, setDraft] = useState(''),
    [notice, setNotice] = useState(''),
    [ai, setAi] = useState(false),
    [source, setSource] = useState('');
  const [device, setDevice] = useState(false);
  useEffect(() => {
    if (!liveEnabled) void hasDeviceModel().then(setDevice);
  }, [liveEnabled]);
  const timer = useTimer();
  const cook = step >= 0 && !!dish;
  const limited =
    userId &&
    (!preferences ||
      preferences.allergyStatus !== 'none' ||
      preferences.exclusions ||
      preferences.diet === 'unknown');
  const catalog = dishes
    .filter((d) => !(data.vegan || preferences?.diet === 'vegan') || d.diet === 'Vegan')
    .filter((d) => preferences?.diet !== 'vegetarian' || d.diet !== 'Egg');
  const features = catalog.filter((d) => d.meal === 'Dinner');
  const hero = features[index % features.length];
  const quick = catalog.filter((d) => d.minutes <= 20 && d !== hero).slice(0, 4);
  const results = catalog.filter(
    (d) =>
      matches(d, query) &&
      (filter === 'All' ||
        (filter === filters[1] ? d.minutes <= 20 : d.meal === filter || d.diet === filter)) &&
      (!stocks || data.pantry.some((item) => matches(d, item))),
  );
  if (sort) results.sort((a, b) => a.minutes - b.minutes);
  const today = day();
  const pickedDate = date || today;
  const days = Array.from({ length: 7 }, (_, i) => day(week * 7 + i));
  const plan = data.plan.filter((m) => m.date === pickedDate);
  const close = () => setModal('');
  const home = !dish && tab === 'sira';
  const who = name || data.name;
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setHour(new Date().getHours());
    try {
      const stored = JSON.parse(localStorage.getItem(key) || 'null');
      if (!sync && valid(stored)) setData(stored);
    } catch {
      setStatus('Storage unavailable');
    }
    const route = () => {
      const [view, id, count, position] = location.hash.slice(1).split('/');
      const dest = tabs.find((t) => t[0] === view)?.[0] ?? 'sira';
      const recipe = lookup(id);
      setTab(dest);
      setDish(recipe);
      setStep(
        recipe &&
          position &&
          Number.isInteger(Number(position)) &&
          Number(position) >= 0 &&
          Number(position) < recipe.steps.length
          ? Number(position)
          : -1,
      );
      setServings(Number(count) >= 1 && Number(count) <= 12 ? Math.floor(Number(count)) : 2);
      setPrep([]);
      close();
      window.scrollTo(0, 0);
    };
    route();
    setReady(true);
    window.addEventListener('hashchange', route);
    return () => window.removeEventListener('hashchange', route);
  }, [key, sync]);
  useEffect(() => {
    if (notice) {
      const timeout = setTimeout(() => setNotice(''), 2400);
      return () => clearTimeout(timeout);
    }
  }, [notice]);
  function update(patch: Partial<Pantry>) {
    const next = { ...data, ...patch };
    setData(next);
    if (sync && userId) {
      setStatus('Saving…');
      queue.current = queue.current.then(async () => {
        const ok = await syncKitchen(userId, next).catch(() => false);
        setStatus(ok ? 'Saved to account' : 'Sync failed — changes are temporary');
        if (!ok) setNotice('Couldn’t save to your account');
      });
    } else
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        setStatus('Storage unavailable');
        setNotice('Couldn’t save on this device');
      }
  }
  function navigate(dest: HomeTab, d?: Dish, n = 2, pos = -1, replace = false) {
    const hash = '#' + dest + (d ? '/' + d.id + '/' + n + (pos >= 0 ? '/' + pos : '') : '');
    if (location.hash !== hash) history[replace ? 'replaceState' : 'pushState'](null, '', hash);
    if (dish !== d) setPrep([]);
    setTab(dest);
    setDish(d);
    setStep(pos);
    setServings(n);
    close();
    window.scrollTo(0, 0);
  }
  function explore(q = '', f = 'All') {
    setQuery(q);
    setFilter(f);
    setStocks(false);
    navigate('explore');
  }
  function kitchen(i: number) {
    setSection(i);
    navigate('kitchen');
  }
  function open(d: Dish, n = 2) {
    navigate(tab, d, n);
  }
  function advance(by: number) {
    if (!dish) return '';
    const next = step + by;
    if (next >= dish.steps.length) {
      update({ cooked: [dish.id, ...data.cooked.filter((id) => id !== dish.id)] });
      navigate(tab, dish, servings, -1, true);
      setModal('Meal complete');
      return 'You did it! Enjoy your ' + dish.title + '.';
    }
    navigate(tab, dish, servings, Math.max(-1, next), cook);
    return dish.steps[next] || dish.title;
  }
  const swipe = useSwipe((by) => setIndex((index + by + features.length) % features.length));
  const stepSwipe = useSwipe((by) => {
    if (cook && dish && step + by >= 0 && step + by < dish.steps.length) advance(by);
  });
  const weekSwipe = useSwipe((by) => changeWeek(by));
  function changeWeek(by: number) {
    const w = week + by;
    setWeek(w);
    setDate(day(w * 7));
  }
  function schedule(d: Dish, n: number) {
    const next: Meal = { id: d.id, servings: n, date: pickedDate, slot };
    update({ plan: [...data.plan.filter((m) => m.date !== pickedDate || m.slot !== slot), next] });
    navigate('meal-plan');
    setNotice('Added to ' + dateLabel(pickedDate));
  }
  function shop(list: string[]) {
    update({
      shopping: Array.from(new Set([...list, ...data.shopping])),
      checked: data.checked.filter((s) => !list.includes(s)),
    });
    setNotice('Shopping list updated');
  }
  function save(d: Dish) {
    update({ saved: toggle(data.saved, d.id) });
    setNotice(data.saved.includes(d.id) ? 'Removed from saved' : 'Saved to My Kitchen');
  }
  function mic() {
    if (voice.enabled) voice.off();
    else setModal('Enable voice');
  }
  async function command(text: string) {
    const intent = homeIntent(text),
      s = text.toLowerCase().replace(/[.!?]+$/, '');
    setSource('');
    if (intent.kind === 'mute') return { reply: 'Microphone off.', mode: 'mute' as const };
    if (intent.kind === 'sleep')
      return { reply: 'Say Hey Sira when you need me.', mode: 'standby' as const };
    if (intent.kind === 'profile') {
      setModal('Profile');
      return { reply: 'Here is your profile.' };
    }
    if (intent.kind === 'navigate') {
      if (intent.tab === 'explore') explore();
      else if (intent.tab === 'kitchen') kitchen(/shopping/.test(s) ? 1 : /pantry/.test(s) ? 2 : 0);
      else navigate(intent.tab);
      return { reply: 'Opening ' + tabs.find((t) => t[0] === intent.tab)?.[1] + '.' };
    }
    if (dish && /^(next( step)?|continue|start( cooking)?|previous( step)?|back)$/.test(s))
      return { reply: advance(/back|previous/.test(s) ? -1 : 1) };
    if (dish && /^(read|repeat|read step|current step)$/.test(s))
      return { reply: dish.steps[Math.max(step, 0)] };
    const time = s.match(/(\d+)\s*(minute|min|second|sec)/);
    if (time && /timer|countdown/.test(s)) {
      const seconds = Number(time[1]) * (time[2].startsWith('m') ? 60 : 1);
      if (seconds > 0 && seconds <= 14400) {
        timer.start(seconds);
        return { reply: 'Timer started for ' + time[0] + '.' };
      }
    }
    if (
      !dish &&
      !limited &&
      !/substitut|swap|instead|too |without|allerg|how (do|can)|don.t have/.test(s)
    ) {
      const meal = slots.find((m) => s.includes(m.toLowerCase()));
      const choices = catalog.filter(
        (d) =>
          (!meal || d.meal === meal) &&
          (!s.includes('vegan') || d.diet === 'Vegan') &&
          (!s.includes('vegetarian') || d.diet !== 'Egg'),
      );
      if (/quick|fast|easy/.test(s)) choices.sort((a, b) => a.minutes - b.minutes);
      const found =
        choices.find((d) => s.includes(d.title.toLowerCase())) ??
        choices.find((d) =>
          s.split(/\W+/).some((t) => t.length >= 4 && d.title.toLowerCase().includes(t)),
        ) ??
        (intent.kind === 'recipe' && intent.query === 'quick' ? choices[0] : undefined) ??
        choices.find((d) => s.split(/\W+/).some((t) => t.length >= 4 && matches(d, t))) ??
        (meal || /vegan|vegetarian|fast|easy/.test(s) ? choices[0] : undefined);
      if (found) {
        open(found);
        return {
          reply:
            found.title + ' takes ' + found.minutes + ' minutes. Say start cooking for the first step.',
        };
      }
    }
    if (device && ai) {
      try {
        const answer = await deviceAnswer(text, dish, step, servings);
        if (answer) {
          setSource('On-device AI');
          return { reply: answer };
        }
      } catch {}
      setSource('AI unavailable · Local guide');
    } else if (liveEnabled && ai) {
      try {
        const response = await fetch('/api/sira/help', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, id: dish?.id, step, servings }),
        });
        if (response.ok) {
          const answer = await response.json();
          setSource('Sira AI');
          return { reply: String(answer.reply) };
        }
      } catch {}
      setSource('AI unavailable · Local guide');
    } else setSource('Local guide');
    return { reply: localHelp(text, dish, Math.max(0, step), servings) };
  }
  const voice = useHomeVoice(command, preferences?.language ?? 'en-IN');
  function ask(s: string) {
    if (!s.trim()) return;
    setModal('Ask Sira');
    setDraft('');
    void voice.command(s);
  }
  const input = (
    <form
      className="ask row"
      onSubmit={(e) => {
        e.preventDefault();
        ask(draft);
      }}
    >
      <Sparkles size={21} />
      <input
        maxLength={300}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder={voice.enabled ? voiceLabels[voice.state] : 'Ask Sira anything…'}
        aria-label="Ask Sira"
      />
      {draft.trim() ? (
        <button aria-label="Send question" className="circle orange">
          <ArrowUp />
        </button>
      ) : (
        <button
          type="button"
          className="circle orange"
          aria-label={voice.enabled ? 'Mute microphone' : 'Enable microphone'}
          onClick={mic}
        >
          {voice.enabled ? <MicOff /> : <Mic />}
        </button>
      )}
    </form>
  );
  function bookmark(d: Dish) {
    return (
      <button
        className="circle save"
        aria-label={'Save ' + d.title}
        aria-pressed={data.saved.includes(d.id)}
        onClick={() => save(d)}
      >
        <Bookmark fill={data.saved.includes(d.id) ? 'currentColor' : 'none'} />
      </button>
    );
  }
  function cards(list: Dish[]) {
    return (
      <div className="recipes">
        {list.map((d) => (
          <article key={d.id}>
            <button className="card" onClick={() => open(d)}>
              <img src={photo(d)} alt="" />
              <h3>{d.title}</h3>
              <span className="row muted">
                <Clock3 />
                {d.minutes} min <i /> {d.diet}
              </span>
            </button>
            {bookmark(d)}
          </article>
        ))}
      </div>
    );
  }
  function counter() {
    return (
      <div className="row count">
        <button
          disabled={servings <= 1}
          aria-label="Decrease servings"
          onClick={() => navigate(tab, dish, servings - 1, -1, true)}
        >
          <Minus />
        </button>
        {servings} serving{servings === 1 ? '' : 's'}
        <button
          disabled={servings >= 12}
          aria-label="Increase servings"
          onClick={() => navigate(tab, dish, servings + 1, -1, true)}
        >
          <Plus />
        </button>
      </div>
    );
  }
  const pageTitle = tabs.find((t) => t[0] === tab)?.[1];
  const nav = (
    <nav aria-label="Main navigation">
      {tabs.map(([id, label, Icon]) => (
        <button
          key={id}
          aria-current={tab === id ? 'page' : undefined}
          onClick={() => (id === 'explore' ? explore() : id === 'kitchen' ? kitchen(0) : navigate(id))}
        >
          <Icon />
          {label}
        </button>
      ))}
    </nav>
  );
  const questions = dish
    ? ['Help with this step', 'What ingredients do I need?', 'It’s too salty']
    : ['A quick dinner for two', 'Something with chickpeas'];
  const prompts = (
    <div className="row wrap prompts">
      {questions.map((q, i) => (
        <button className="pill" key={q} onClick={() => ask(q)}>
          {i === 0 ? <Clock3 /> : <Leaf />}
          {q}
        </button>
      ))}
    </div>
  );
  return (
    <main className="zk" aria-busy={!ready}>
      <header>
        <div className="shell between">
          <button className="logo" onClick={() => navigate('sira')}>
            <BrandLogo />
          </button>
          {nav}
          <div className="row actions">
            {!home && !dish && (
              <button
                className="circle orange"
                onClick={() => setModal('Ask Sira')}
                aria-label="Talk to Sira"
              >
                <AudioLines />
              </button>
            )}

            <button className="circle" aria-label="Saved recipes" onClick={() => kitchen(0)}>
              <Bookmark />
            </button>
            <button className="circle avatar" aria-label="Profile" onClick={() => setModal('Profile')}>
              {who ? who[0].toUpperCase() : <UserRound />}
            </button>
          </div>
        </div>
      </header>
      <div className="dock">
        {timer.bar}
        {voice.enabled && (
          <button className="primary" onClick={voice.off}>
            <MicOff />
            {voiceLabels[voice.state]}
          </button>
        )}
      </div>

      <div className="shell content">
        {limited && (
          <p className="panel">
            Personal recommendations are paused. These recipes are unscreened. Check every ingredient
            against your dietary restrictions.
          </p>
        )}
        {home ? (
          <>
            <div className="hero">
              <section className="companion">
                <div className="hello row">
                  <Sun />
                  {greeting(hour).replace(',', '')}
                  {who ? ', ' + who : ''}
                </div>
                <h1>
                  What are we
                  <br /> cooking <em>today?</em>
                </h1>
                <button
                  className="orbButton"
                  onClick={() => setModal('Ask Sira')}
                  aria-label="Talk to Sira"
                >
                  <Orb active={voice.enabled} />
                </button>
                {input}
                {prompts}
              </section>
              <section className="feature" {...swipe} aria-label="Featured recipes">
                <img key={hero.id} src={photo(hero)} alt={hero.title} draggable={false} />
                <div className="between top">
                  <span className="pill">
                    <Flame /> {limited ? 'From the catalog' : 'Dinner inspiration'}
                  </span>
                  {bookmark(hero)}
                </div>
                <div className="featureText">
                  <h2>{hero.title}</h2>
                  <div className="row">
                    <Clock3 />
                    {hero.minutes} min
                    <i />
                    <Users />2 servings
                    <i />
                    <Leaf />
                    {hero.diet}
                  </div>
                  <div className="between">
                    <button className="primary" onClick={() => open(hero)}>
                      Try this recipe <ArrowRight />
                    </button>
                    <div className="row arrows">
                      {[-1, 1].map((n) => (
                        <button
                          key={n}
                          className="circle"
                          aria-label={n < 0 ? 'Previous recipe' : 'Next recipe'}
                          onClick={() => setIndex((index + n + features.length) % features.length)}
                        >
                          {n < 0 ? <ChevronLeft /> : <ChevronRight />}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            </div>
            <div className="between heading">
              <h2>Quick & easy</h2>
              <button className="text" onClick={() => explore('', filters[1])}>
                Explore all <ArrowRight />
              </button>
            </div>
            {cards(quick)}
          </>
        ) : dish ? (
          <section className="stack">
            <div className="between">
              <button
                className="text"
                onClick={() => (cook ? navigate(tab, dish, servings) : navigate(tab))}
              >
                <ArrowLeft />
                {cook ? 'Recipe' : pageTitle}
              </button>
              <button className="text" onClick={() => setModal('Ask Sira')}>
                <Sparkles />
                Ask Sira
              </button>
            </div>
            <div className={cook ? 'detail cooking' : 'detail'}>
              <div className="detailPhoto">
                <img src={photo(dish)} alt={dish.title} />
                {bookmark(dish)}
              </div>
              <div className="stack">
                <div className="row muted">
                  <Clock3 />
                  {dish.minutes} min
                  <i />
                  {dish.diet}
                  <i />
                  {dish.meal}
                </div>
                <h1>{dish.title}</h1>
                {cook ? (
                  <div className="stack steps" {...stepSwipe}>
                    <progress value={step + 1} max={dish.steps.length} />
                    <div className="between">
                      <b>
                        Step {step + 1} of {dish.steps.length}
                      </b>
                      <button
                        className="circle"
                        aria-label="Read step aloud"
                        onClick={() => {
                          voice.off();
                          if (window.speechSynthesis)
                            window.speechSynthesis.speak(new SpeechSynthesisUtterance(dish.steps[step]));
                          else setNotice('Speech unavailable');
                        }}
                      >
                        <Volume2 />
                      </button>
                    </div>
                    <p key={step}>{dish.steps[step]}</p>
                    <div className="row wrap">
                      <button className="pill" onClick={() => setModal('Set timer')}>
                        <Timer />
                        Set timer
                      </button>
                      <button className="pill" onClick={() => ask('Help with this step')}>
                        <Sparkles />
                        I’m stuck
                      </button>
                    </div>
                    <div className="between">
                      <button
                        disabled={!step}
                        className="circle"
                        aria-label="Previous step"
                        onClick={() => advance(-1)}
                      >
                        <ChevronLeft />
                      </button>
                      <button className="primary" onClick={() => advance(1)}>
                        {step === dish.steps.length - 1 ? 'Finish cooking' : 'Next step'}
                        <ArrowRight />
                      </button>
                    </div>
                    <small>Swipe between steps or enable the mic and say “Next step”.</small>
                    <details>
                      <summary>Ingredients for {servings}</summary>
                      {scaled(dish, servings).map((i) => (
                        <p key={i}>{i}</p>
                      ))}
                    </details>
                  </div>
                ) : (
                  <>
                    <p>{dish.summary}</p>
                    {counter()}
                    <div className="row wrap">
                      <button className="primary" onClick={() => advance(1)}>
                        Start cooking <ArrowRight />
                      </button>
                      <button
                        className="pill"
                        onClick={() => {
                          setSlot(dish.meal);
                          setModal('Plan a meal');
                        }}
                      >
                        <CalendarPlus />
                        Add to plan
                      </button>
                    </div>
                    <div className="between">
                      <h2>Ingredients</h2>
                      <button
                        className="text"
                        disabled={prep.length === dish.ingredients.length}
                        onClick={() =>
                          shop(
                            scaled(dish, servings).filter((_, i) => !prep.includes(dish.ingredients[i])),
                          )
                        }
                      >
                        <ShoppingBasket />
                        Add unchecked
                      </button>
                    </div>
                    <div>
                      {scaled(dish, servings).map((line, i) => (
                        <label className="check" key={i}>
                          <input
                            type="checkbox"
                            checked={prep.includes(dish.ingredients[i])}
                            onChange={() => setPrep(toggle(prep, dish.ingredients[i]))}
                          />
                          <span>{line}</span>
                        </label>
                      ))}
                    </div>
                    <small>
                      {dish.allergens && 'Contains ' + dish.allergens + '. '}Check labels and
                      cross-contact risks before cooking.
                    </small>
                    <h2>Method</h2>
                    <ol>
                      {dish.steps.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ol>
                    <p className="panel">
                      <b>Sira’s tip · </b>
                      {dish.tip}
                    </p>
                  </>
                )}
              </div>
            </div>
          </section>
        ) : (
          <section className="stack">
            <h1>{pageTitle}</h1>
            {tab === 'explore' ? (
              <>
                <form className="ask row" onSubmit={(e) => e.preventDefault()}>
                  <Search />
                  <input
                    aria-label="Search recipes"
                    value={query}
                    placeholder="Search recipes or ingredients"
                    onChange={(e) => setQuery(e.target.value)}
                  />
                  <button
                    className="circle"
                    aria-label="Filters"
                    type="button"
                    onClick={() => setModal('Filters')}
                  >
                    <SlidersHorizontal />
                  </button>
                </form>
                <div className="row wrap">
                  {filters.map((f) => (
                    <button
                      key={f}
                      className="pill"
                      aria-pressed={f === filter}
                      onClick={() => setFilter(f)}
                    >
                      {f}
                    </button>
                  ))}
                </div>
                {results.length ? (
                  cards(results)
                ) : (
                  <div className="panel stack">
                    No recipes match these filters.
                    <button className="text" onClick={() => explore()}>
                      Clear filters
                    </button>
                  </div>
                )}
              </>
            ) : tab === 'meal-plan' ? (
              <>
                <div className="between">
                  <button className="circle" aria-label="Previous week" onClick={() => changeWeek(-1)}>
                    <ChevronLeft />
                  </button>
                  <button
                    className="text"
                    onClick={() => {
                      setWeek(0);
                      setDate(today);
                    }}
                  >
                    {week === 0 ? 'This week' : 'Back to today'}
                  </button>
                  <button className="circle" aria-label="Next week" onClick={() => changeWeek(1)}>
                    <ChevronRight />
                  </button>
                </div>
                <div className="week" {...weekSwipe}>
                  {days.map((s) => (
                    <button
                      key={s}
                      aria-label={dateLabel(s)}
                      aria-pressed={s === pickedDate}
                      onClick={() => setDate(s)}
                    >
                      {dateLabel(s).split(',')[0]}
                      <strong>{Number(s.slice(-2))}</strong>
                      {data.plan.some((m) => m.date === s) && <i />}
                    </button>
                  ))}
                </div>
                <div className="between">
                  <h2>{dateLabel(pickedDate)}</h2>
                  {plan.length > 0 && (
                    <button
                      className="text"
                      onClick={() => shop(plan.flatMap((m) => scaled(lookup(m.id)!, m.servings)))}
                    >
                      <ShoppingBasket />
                      Shop this day
                    </button>
                  )}
                </div>
                {slots.map((s) => {
                  const m = plan.find((m) => m.slot === s),
                    d = m && lookup(m.id);
                  return (
                    <div key={s} className="panel between">
                      <div className="stack">
                        <b>{s}</b>
                        {m && d ? (
                          <button className="line" onClick={() => open(d, m.servings)}>
                            <img src={photo(d)} alt="" />
                            <span>
                              {d.title}
                              <small>
                                {m.servings} servings · {d.minutes} min
                              </small>
                            </span>
                          </button>
                        ) : (
                          <button
                            className="text"
                            onClick={() => {
                              setSlot(s);
                              setModal('Add a recipe');
                            }}
                          >
                            <Plus />
                            Add recipe
                          </button>
                        )}
                      </div>
                      {m && (
                        <button
                          className="circle"
                          aria-label={'Remove ' + s}
                          onClick={() => update({ plan: data.plan.filter((i) => i !== m) })}
                        >
                          <Trash2 />
                        </button>
                      )}
                    </div>
                  );
                })}
              </>
            ) : (
              <>
                <div className="row wrap">
                  {sections.map((label, i) => (
                    <button
                      key={label}
                      className="pill"
                      aria-pressed={i === section}
                      onClick={() => setSection(i)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {section === 0 || section === 3 ? (
                  (section === 0 ? data.saved : data.cooked).length ? (
                    cards((section === 0 ? data.saved : data.cooked).map((id) => lookup(id)!))
                  ) : (
                    <div className="panel stack">
                      {section === 0
                        ? 'Bookmark recipes to collect them here.'
                        : 'Recipes you finish will appear here.'}
                      <button className="text" onClick={() => explore()}>
                        Explore recipes <ArrowRight />
                      </button>
                    </div>
                  )
                ) : (
                  <List
                    data={data}
                    update={update}
                    pantry={section === 2}
                    find={() => {
                      explore();
                      setStocks(true);
                    }}
                  />
                )}
                <small>{status}</small>
              </>
            )}
          </section>
        )}
      </div>
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
      {modal && (
        <Sheet title={modal} close={close}>
          {modal === 'Profile' ? (
            <>
              {name ? (
                <h3>{name}</h3>
              ) : (
                <form
                  className="row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    update({ name: String(new FormData(e.currentTarget).get('name')).trim() });
                    close();
                  }}
                >
                  <input
                    className="field"
                    name="name"
                    aria-label="Your name"
                    placeholder="Your name"
                    maxLength={32}
                    defaultValue={data.name}
                  />
                  <button className="primary">Save</button>
                </form>
              )}
              <small>{status}</small>
              {preferences && (
                <p>
                  Diet · {preferences.diet.replaceAll('_', ' ')}
                  <br />
                  Allergies · {preferences.allergies || preferences.allergyStatus}
                  <br />
                  Avoid · {preferences.exclusions || 'None specified'}
                </p>
              )}
              {preferences?.diet !== 'vegan' && (
                <label className="check">
                  <input
                    type="checkbox"
                    checked={data.vegan}
                    onChange={() => {
                      setIndex(0);
                      update({ vegan: !data.vegan });
                    }}
                  />
                  Show vegan recipes only in discovery
                </label>
              )}
              <button className="pill" onClick={mic}>
                {voice.enabled ? 'Turn off microphone' : 'Enable voice commands'}
              </button>
              {liveEnabled && (
                <button
                  className="pill"
                  onClick={() => {
                    voice.off();
                    setModal('Voice companion');
                  }}
                >
                  Live AI conversation
                </button>
              )}
              {userId ? (
                <form action={signOut}>
                  <button className="text">Sign out</button>
                </form>
              ) : canSignIn ? (
                <a className="text" href="/auth">
                  Sign in or create account
                </a>
              ) : (
                <small>Guest kitchen · Account sign-in is unavailable on this server.</small>
              )}
              <a className="text" href="/legal">
                Privacy & terms
              </a>
            </>
          ) : modal === 'Enable voice' ? (
            <>
              <p>
                Your browser’s speech service may process nearby audio. Sira listens for commands and
                “Hey Sira” while this page is active. Mute anytime to stop.
              </p>
              <button
                className="primary"
                onClick={() => {
                  setModal('Ask Sira');
                  void voice.start();
                }}
              >
                <Mic />
                Enable microphone
              </button>
            </>
          ) : modal === 'Voice companion' ? (
            <RealtimePilot enabled={!!liveEnabled} onClose={close} />
          ) : modal === 'Ask Sira' ? (
            <>
              {dish && (
                <b>
                  {dish.title} {cook ? '· Step ' + (step + 1) : ''}
                </b>
              )}
              {(liveEnabled || device) && (
                <label className="check">
                  <input type="checkbox" checked={ai} onChange={() => setAi(!ai)} />
                  {device
                    ? 'Use on-device AI for cooking questions'
                    : 'AI answers · Send questions and recipe context to OpenAI'}
                </label>
              )}
              {voice.heard && <div className="bubble">{voice.heard}</div>}
              <div className="panel" aria-live="polite">
                <b>{source || 'Sira'}</b>
                <p>
                  {voice.error ||
                    voice.reply ||
                    (voice.state === 'processing'
                      ? 'Thinking…'
                      : dish
                        ? 'Ask about this recipe, a swap or a tricky step.'
                        : 'What would you like to cook? I can find recipes or help troubleshoot a dish.')}
                </p>
              </div>
              {prompts}
              {input}
              {voice.enabled && (
                <div className="between">
                  <button className="text" onClick={voice.listen}>
                    {voiceLabels[voice.state]} · Listen now
                  </button>
                  <button className="circle" aria-label="Mute" onClick={voice.off}>
                    <MicOff />
                  </button>
                </div>
              )}
            </>
          ) : modal === 'Set timer' ? (
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                timer.start(Math.round(Number(new FormData(e.currentTarget).get('minutes')) * 60));
                close();
              }}
            >
              <label>
                Minutes
                <input
                  type="number"
                  className="field"
                  name="minutes"
                  min=".1"
                  max="240"
                  step=".1"
                  required
                  defaultValue={dish?.steps[step]?.match(/(\d+) minutes/)?.[1] || 5}
                />
              </label>
              <small>Keep this tab open for the alert.</small>
              <button className="primary">{timer.bar ? 'Replace timer' : 'Start timer'}</button>
            </form>
          ) : modal === 'Plan a meal' && dish ? (
            <>
              <input
                className="field"
                aria-label="Plan date"
                type="date"
                value={pickedDate}
                onChange={(e) => {
                  if (e.target.value) {
                    setDate(e.target.value);
                    setWeek(Math.floor((Date.parse(e.target.value) - Date.parse(today)) / 604800000));
                  }
                }}
              />
              <div className="row wrap">
                {slots.map((s) => (
                  <button key={s} className="pill" aria-pressed={slot === s} onClick={() => setSlot(s)}>
                    {s}
                  </button>
                ))}
              </div>
              <p>
                {dish.title} · {servings} servings
              </p>
              <button className="primary" onClick={() => schedule(dish, servings)}>
                {plan.some((m) => m.slot === slot) ? 'Replace existing meal' : 'Add to plan'}
              </button>
            </>
          ) : modal === 'Add a recipe' ? (
            <>
              <p>
                {slot} · {dateLabel(pickedDate)} · 2 servings
              </p>
              {catalog.map((d) => (
                <button key={d.id} className="line" onClick={() => schedule(d, 2)}>
                  <img alt="" src={photo(d)} />
                  {d.title}
                  <Plus />
                </button>
              ))}
            </>
          ) : modal === 'Filters' ? (
            <>
              <label className="check">
                <input type="checkbox" checked={sort} onChange={() => setSort(!sort)} />
                Shortest cooking time first
              </label>
              <label className="check">
                <input type="checkbox" checked={stocks} onChange={() => setStocks(!stocks)} />
                Uses at least one pantry item
              </label>
              <button className="primary" onClick={close}>
                Show {results.length} recipes
              </button>
            </>
          ) : (
            <>
              <ChefHat size={56} />
              <h3>Enjoy your {dish?.title}!</h3>
              <p>Added to your cooking history.</p>
              <button className="primary" onClick={() => kitchen(3)}>
                View cooked recipes
              </button>
            </>
          )}
        </Sheet>
      )}
    </main>
  );
}

function List({
  data,
  update,
  pantry,
  find,
}: {
  data: Pantry;
  update: (patch: Partial<Pantry>) => void;
  pantry: boolean;
  find: () => void;
}) {
  const key = pantry ? 'pantry' : 'shopping',
    list = data[key];
  return (
    <div className="stack panel">
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          const value = String(new FormData(e.currentTarget).get('item')).trim();
          if (value && !list.includes(value)) update({ [key]: [value, ...list] });
          e.currentTarget.reset();
        }}
      >
        <input
          required
          className="field"
          name="item"
          maxLength={100}
          aria-label="New item"
          placeholder={pantry ? 'Ingredient, e.g. rice' : 'Add a shopping item'}
        />
        <button className="circle orange" aria-label="Add item">
          <Plus />
        </button>
      </form>
      {list.map((item) => (
        <div key={item} className="between">
          <label className="check">
            {!pantry && (
              <input
                type="checkbox"
                checked={data.checked.includes(item)}
                onChange={() => update({ checked: toggle(data.checked, item) })}
              />
            )}
            <span>{item}</span>
          </label>
          <button
            className="circle"
            aria-label={'Remove ' + item}
            onClick={() =>
              update({
                [key]: list.filter((i) => i !== item),
                ...(!pantry && { checked: data.checked.filter((i) => i !== item) }),
              })
            }
          >
            <X />
          </button>
        </div>
      ))}
      {pantry && list.length > 0 && (
        <button className="primary" onClick={find}>
          Find recipes
        </button>
      )}
      {!pantry && data.checked.length > 0 && (
        <button
          className="pill"
          onClick={() =>
            update({ shopping: list.filter((i) => !data.checked.includes(i)), checked: [] })
          }
        >
          <Check />
          Clear purchased
        </button>
      )}
    </div>
  );
}
