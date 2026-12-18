'use client';
import { useState, useEffect, useRef } from 'react';
import {
  AudioLines,
  Flower,
  Gift,
  Share2,
  Compass,
  CalendarDays,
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
  X,
  Sparkles,
  UserRound,
  Leaf,
  ChefHat,
  SlidersHorizontal,
  CalendarPlus,
  Sun,
  Flame,
} from 'lucide-react';
import { MobileHome } from './MobileHome';
import { Planner, groceries } from './Planner';
import { Cooking } from './Cooking';
import {
  dishes,
  scaled,
  photo,
  plated,
  difficulty,
  stepDuration,
  type Dish,
} from '@/lib/recipes/catalog';
import { lookup, slots, empty, day, valid, toggle, type Pantry, type Meal } from '@/lib/kitchen';
import { signOut } from '@/app/auth/actions';
import { syncKitchen } from '@/app/home/actions';
import { validatePreferences, type Preferences } from '@/lib/onboarding';
import { voiceLabels } from '@/lib/voice-state';
import { homeIntent, greeting, type HomeTab } from '@/lib/sira/home-intent';
import { deviceAnswer, deviceStatus, prepareModel } from '@/lib/sira/device';
import {
  getIndex,
  guide,
  recommend,
  other,
  safety,
  swapping,
  portions,
  matches,
  pantryHits,
} from '@/lib/sira/match';
import { Conversation, type Turn } from './Conversation';
import { MicCheck } from '../sira/MicCheck';
import { normalizeCommand, sayDuration, spokenSeconds } from '@/lib/sira/commands';
import { useHomeVoice } from '../sira/useHomeVoice';
import { RealtimePilot } from '../sira/RealtimePilot';
import { BrandLogo } from '../auth/BrandLogo';
import { Sheet, useSwipe, Orb, useTimer } from './controls';

const tabs = [
  ['sira', 'Sira', Flower],
  ['explore', 'Explore', Compass],
  ['meal-plan', 'Meal Plan', CalendarDays],
  ['kitchen', 'My Kitchen', Gift],
] as const;
const sections = ['Saved', 'Shopping list', 'Pantry', 'Cooked'];
const filters = ['All', 'Quick', 'Beginner-friendly', 'Vegan', ...slots];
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
export function Kitchen({
  canSignIn,
  userId,
  name,
  liveEnabled,
  preferences: accountPreferences,
  initial,
  sync,
}: Props) {
  const [guestPreferences, setGuestPreferences] = useState<Preferences | null>(null);
  const preferences = userId ? accountPreferences : guestPreferences;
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
  const [checkingMic, setCheckingMic] = useState(false);
  const [modelState, setModelState] = useState<
    'ready' | 'unavailable' | 'downloadable' | 'loading' | 'failed'
  >('unavailable');
  const device = modelState === 'ready';
  useEffect(() => {
    if (!liveEnabled) void deviceStatus().then(setModelState);
  }, [liveEnabled]);
  const liveOption = liveEnabled && (
    <button
      className="pill"
      disabled={checkingMic}
      onClick={() => {
        voice.off();
        setModal('Voice companion');
      }}
    >
      <AudioLines />
      Live AI conversation
    </button>
  );
  const aiChoice =
    liveEnabled || device ? (
      <label className="check">
        <input type="checkbox" checked={ai} onChange={(e) => setAi(e.target.checked)} />
        {device
          ? 'Use on-device AI for cooking questions'
          : 'AI answers · Send recent chat and recipe context to OpenAI'}
      </label>
    ) : modelState !== 'unavailable' ? (
      <div className="stack">
        <small>
          {modelState === 'failed'
            ? 'Download unavailable. Check storage or keep using the local guide.'
            : 'Optional on-device AI for voice and text. Your browser may download several GB. Use Wi-Fi.'}
        </small>
        <button
          className="pill"
          disabled={modelState === 'loading'}
          onClick={async () => {
            setModelState('loading');
            try {
              await prepareModel();
              setModelState('ready');
              setAi(true);
            } catch {
              setModelState('failed');
            }
          }}
        >
          {modelState === 'loading' ? 'Preparing on-device AI…' : 'Download and use on-device AI'}
        </button>
      </div>
    ) : null;
  const [turns, setTurns] = useState<Turn[]>([]);
  const [candidates, setCandidates] = useState<Dish[]>([]);
  const [suggested, setSuggested] = useState<Dish>();
  const [count, setCount] = useState(2);
  const [ideas, setIdeas] = useState<Dish[]>([]);
  const [resume, setResume] = useState<{ id: string; n: number; step: number } | null>(null);
  function remember(next: typeof resume) {
    setResume(next);
    try {
      localStorage.setItem(key + '-progress', JSON.stringify(next));
    } catch {}
  }
  const [splash, setSplash] = useState(false);
  useEffect(() => {
    let timeout: number | undefined;
    try {
      if (
        !location.hash &&
        !sessionStorage.getItem('zest-welcome') &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        setSplash(true);
        timeout = window.setTimeout(() => {
          setSplash(false);
          try {
            sessionStorage.setItem('zest-welcome', '1');
          } catch {}
        }, 1050);
      }
    } catch {}
    return () => {
      window.clearTimeout(timeout);
      setSplash(false);
    };
  }, []);
  useEffect(() => {
    if (ready && dish && step >= 0) {
      const progress = { id: dish.id, n: servings, step };
      remember(progress);
      if (
        sync &&
        (data.progress?.id !== dish.id || data.progress.n !== servings || data.progress.step !== step)
      )
        update({ progress });
    }
  }, [dish, step, servings]);

  const activeTurn = useRef(0);
  useEffect(() => {
    if (modal === 'Ask Sira') void getIndex();
  }, [modal]);
  const timer = useTimer(() => voice.read('Your timer is done'));
  const cook = step >= 0 && !!dish;
  const limited =
    (userId || preferences) &&
    (!preferences ||
      preferences.allergyStatus !== 'none' ||
      preferences.exclusions ||
      preferences.diet === 'unknown');
  const catalog = dishes
    .filter((d) => !(data.vegan || preferences?.diet === 'vegan') || d.diet === 'Vegan')
    .filter((d) => preferences?.diet !== 'vegetarian' || d.diet !== 'Egg');
  const features = [
    'matar',
    'butter-paneer',
    'palak',
    'dal',
    'fried-rice',
    'bowl',
    'curry',
    'noodles',
    'tofu',
    'pasta',
  ]
    .flatMap((id) => catalog.filter((d) => d.id === id))
    .slice(0, 6);
  const hero = features[index % features.length];
  const quick = catalog.filter((d) => d.minutes <= 20 && d !== hero).slice(0, 4);
  const results = catalog.filter(
    (d) =>
      matches(d, query) &&
      (filter === 'All' ||
        (filter === filters[1]
          ? d.minutes <= 20
          : filter === filters[2]
            ? difficulty(d) === 'Easy'
            : d.meal === filter || d.diet === filter)) &&
      (!stocks || pantryHits(d, data.pantry).length > 0),
  );
  if (stocks)
    results.sort((a, b) => pantryHits(b, data.pantry).length - pantryHits(a, data.pantry).length);
  if (sort) results.sort((a, b) => a.minutes - b.minutes);
  const today = day();
  const pickedDate = date || today;
  const monday = -((new Date().getDay() + 6) % 7);
  const days = Array.from({ length: 7 }, (_, i) => day(monday + week * 7 + i));
  const plan = data.plan.filter((m) => m.date === pickedDate);
  const close = () => setModal('');
  const home = !dish && tab === 'sira';
  const who = name || data.name;
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setHour(new Date().getHours());
    if (!userId)
      try {
        setGuestPreferences(
          validatePreferences(JSON.parse(localStorage.getItem('zest-preferences') || 'null')),
        );
      } catch {}
    try {
      const last =
        sync && initial?.progress !== undefined
          ? initial.progress
          : JSON.parse(localStorage.getItem(key + '-progress') || 'null');
      if (
        last &&
        lookup(last.id)?.steps[last.step] &&
        Number.isInteger(last.step) &&
        Number.isInteger(last.n) &&
        last.n > 0 &&
        last.n <= 12
      )
        setResume(last);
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
    setIdeas([]);
    if (!d) {
      setSuggested(undefined);
      setCandidates([]);
      setCount(2);
    }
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
      remember(null);
      update({ progress: null, cooked: [dish.id, ...data.cooked.filter((id) => id !== dish.id)] });
      navigate(tab, dish, servings, -1, true);
      setModal('Meal complete');
      return 'You did it! Enjoy your ' + dish.title + '.';
    }
    navigate(tab, dish, servings, Math.max(-1, next), cook);
    return dish.steps[next] || dish.title;
  }
  const swipe = useSwipe((by) => setIndex((index + by + features.length) % features.length));
  function changeWeek(by: number) {
    const w = by ? week + by : 0;
    setWeek(w);
    setDate(by ? day(monday + w * 7) : today);
  }
  async function share(d: Dish) {
    const url = location.origin + '/#explore/' + d.id + '/' + servings;
    try {
      if (navigator.share) await navigator.share({ title: d.title + ' · Zest', url });
      else {
        await navigator.clipboard.writeText(url);
        setNotice('Recipe link copied');
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') window.prompt('Copy recipe link', url);
    }
  }
  function schedule(d: Dish, n: number) {
    const next: Meal = { id: d.id, servings: n, date: pickedDate, slot };
    update({ plan: [...data.plan.filter((m) => m.date !== pickedDate || m.slot !== slot), next] });
    navigate('meal-plan');
    setNotice('Added to ' + dateLabel(pickedDate));
  }
  function shop(list: string[]) {
    update({
      shopping: Array.from(new Set([...groceries(list), ...data.shopping])),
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
    const id = ++activeTurn.current;
    const response = await handle(text);
    if (activeTurn.current === id) {
      setTurns((history) => [
        ...history.slice(-9),
        { question: text, reply: response.reply, dish: response.suggestion, count: response.n },
      ]);
    }
    return response;
  }
  async function handle(
    text: string,
  ): Promise<{ reply: string; mode?: 'standby' | 'mute'; suggestion?: Dish; n?: number }> {
    const s = normalizeCommand(text);
    const intent = homeIntent(s);
    const current = dish ?? suggested;
    const n = portions(s) ?? (dish ? servings : count);
    const last = turns.at(-1);
    if (intent.kind === 'repeat')
      return {
        reply:
          cook && dish ? dish.steps[step] : (last?.reply ?? 'Ask me for a recipe or a cooking tip.'),
      };
    if (safety.test(s)) return { reply: guide(s, current, Math.max(step, 0), n, null) };
    setSource('');
    if (intent.kind === 'mute') return { reply: 'Microphone off.', mode: 'mute' as const };
    if (intent.kind === 'sleep')
      return { reply: 'Say Hey Sira when you need me.', mode: 'standby' as const };
    if (/^(test|check)( my| the)? (mic|microphone)$/.test(s))
      return { reply: 'I can hear you. Say something with paneer, or ask for a quick dinner.' };
    const listCommand = s.match(/^add (.{1,80}?) to (?:my |the )?(pantry|shopping list)$/);
    if (listCommand && !/^(this|it|recipe|ingredients|this recipe)$/.test(listCommand[1])) {
      const field = listCommand[2] === 'pantry' ? 'pantry' : 'shopping';
      const item = listCommand[1];
      if (data[field].some((line) => line.toLowerCase() === item))
        return { reply: item + ' is already there.' };
      if (field === 'shopping') shop([item]);
      else update({ pantry: [item, ...data.pantry] });
      return { reply: 'Added ' + item + ' to your ' + listCommand[2] + '.' };
    }
    if (s === 'close' || s === 'close chat') {
      close();
      return { reply: 'Closed.' };
    }
    if (/^(resume cooking|pick up where i left off)$/.test(s)) {
      const next = resume && lookup(resume.id);
      if (!resume || !next) return { reply: 'There’s no recipe in progress. Ask me for a dish.' };
      navigate('kitchen', next, resume.n, resume.step);
      return { reply: next.title + '. ' + next.steps[resume.step] };
    }
    if (cook && dish && /^(exit cooking|stop cooking|leave cooking)$/.test(s)) {
      navigate(tab, dish, servings, -1, true);
      return { reply: 'I saved your place. Say resume cooking to continue.' };
    }
    if (tab === 'meal-plan' && !dish && /^(next|previous) week$/.test(s)) {
      changeWeek(s === 'next week' ? 1 : -1);
      return { reply: 'Showing ' + s + '.' };
    }
    if (
      current &&
      /^(add|put)( this| it| recipe| ingredients| this recipe)? (to|on)( my| the)? shopping list$/.test(
        s,
      )
    ) {
      shop(scaled(current, n));
      return { reply: 'I added the ingredients for ' + current.title + ' to your shopping list.' };
    }
    if (
      current &&
      /^(add|schedule|plan)( it| this| this recipe)? (to |in |for )?(my |the )?(meal plan|breakfast|lunch|dinner|today|tomorrow)( breakfast| lunch| dinner)?$/.test(
        s,
      )
    ) {
      const target = day(s.includes('tomorrow') ? 1 : 0);
      const meal = slots.find((slot) => s.includes(slot.toLowerCase())) ?? current.meal;
      if (data.plan.some((m) => m.date === target && m.slot === meal))
        return {
          reply: 'You already have ' + meal.toLowerCase() + ' planned. Open Meal Plan to change it.',
        };
      update({ plan: [...data.plan, { id: current.id, slot: meal, date: target, servings: n }] });
      return {
        reply:
          'Planned ' + current.title + ' for ' + meal.toLowerCase() + ' on ' + dateLabel(target) + '.',
      };
    }
    if (!dish && home && !ideas.length && /^(next|previous)( recipe)?$/.test(s)) {
      const i = (index + (s.startsWith('next') ? 1 : -1) + features.length) % features.length;
      setIndex(i);
      return { reply: features[i].title + '. Say try this recipe to open it.' };
    }
    if (!dish && /^(open|show|cook) /.test(s)) {
      const target = catalog.find((d) => s.endsWith(d.title.toLowerCase()));
      if (target) {
        open(target, n);
        return { reply: target.title + '. Say start cooking to begin.' };
      }
    }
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
    if (!dish && home && !ideas.length && s === 'try this recipe' && !limited) {
      open(hero, n);
      return { reply: hero.title + '. Say start cooking to begin.' };
    }
    if (ideas.length) {
      const picked = /^(1|one|first|number one|first one)$/.test(s)
        ? ideas[0]
        : /^(2|two|second|number two|second one)$/.test(s)
          ? ideas[1]
          : ideas.find((d) => s.includes(d.title.toLowerCase()));
      if (picked) {
        open(picked, n);
        return { reply: picked.title + '. Say start cooking to begin.' };
      }
    }
    if (
      !dish &&
      !limited &&
      /^(something with paneer|paneer|पनीर)$/.test(s) &&
      catalog.some((d) => d.id === 'butter-paneer')
    ) {
      const options = [lookup('butter-paneer')!, lookup('palak')!];
      setIdeas(options);
      setSuggested(options[0]);
      setCandidates(options.slice(1));
      if (matchMedia('(max-width:820px)').matches && home) close();
      else setModal('Ask Sira');
      return { reply: 'Here are two ideas. Say one for paneer butter masala, or two for palak paneer.' };
    }
    if (/^(pause|resume)( the| my)? timer$/.test(s)) {
      if (!timer.remaining) return { reply: 'No timer is running.' };
      const pause = s.startsWith('pause');
      if (pause !== !!timer.paused) timer.togglePause();
      return { reply: (pause ? 'Paused. ' : 'Running. ') + sayDuration(timer.remaining) + ' left.' };
    }
    if (
      /^(how (much time|long)( is)? (left|remaining)( on (the |my )?timer)?|check timer|timer status)$/.test(
        s,
      )
    ) {
      return {
        reply: timer.remaining
          ? sayDuration(timer.remaining) + (timer.paused ? ' left, paused.' : ' left.')
          : 'No timer is running.',
      };
    }
    if (/^(set|start)( a| the)? timer$/.test(s)) {
      const duration = dish && cook ? stepDuration(dish, step) : 0;
      if (duration && !timer.remaining) {
        timer.start(duration);
        close();
        return { reply: 'Timer started for ' + sayDuration(duration) + '.' };
      }
      if (timer.remaining) return { reply: 'There’s already a timer. Say cancel timer first.' };
      setModal('Set timer');
      return { reply: 'How long? Say a duration, like two minutes.' };
    }
    if (
      !dish &&
      suggested &&
      /^(open|show|try|start|cook)( it| recipe| cooking| this recipe)?$/.test(s)
    ) {
      const start = /start|cook/.test(s);
      navigate(tab, suggested, n, start ? 0 : -1);
      return { reply: start ? suggested.steps[0] : suggested.summary };
    }
    if (
      dish &&
      /^(next( step)?|continue|start( cooking)?|previous( step)?|back|finish cooking)$/.test(s)
    ) {
      if (step >= 0 && /^start/.test(s)) return { reply: dish.steps[step] };
      if (/finish/.test(s) && step !== dish.steps.length - 1)
        return { reply: 'You still have steps left. Say next step to continue.' };
      if (step === dish.steps.length - 1 && /next|continue/.test(s))
        return { reply: 'That’s the last step. Say finish cooking when you’re done.' };
      if (step <= 0 && /back|previous/.test(s))
        return { reply: 'You’re at the first step. ' + dish.steps[0] };
      return { reply: advance(/back|previous/.test(s) ? -1 : 1) };
    }
    if (dish && /^(read|repeat|read step|current step)$/.test(s))
      return { reply: dish.steps[Math.max(step, 0)] };
    if (current && /^(save|bookmark)( it| this| this recipe| recipe)?$/.test(s)) {
      if (!data.saved.includes(current.id)) save(current);
      return { reply: current.title + ' is saved in My Kitchen.' };
    }
    const seconds = spokenSeconds(s);
    if (seconds !== null && (/timer|countdown|टाइमर/.test(s) || modal === 'Set timer')) {
      if (seconds > 0 && seconds <= 14400) {
        if (timer.remaining) return { reply: 'There’s already a timer. Say cancel timer first.' };
        timer.start(seconds);
        close();
        return { reply: 'Timer started for ' + sayDuration(seconds) + '.' };
      }
      return { reply: 'Timers can run from one second to four hours.' };
    }
    if (/^(stop|cancel|dismiss)( the)? timer$/.test(s)) {
      timer.start(0);
      return { reply: 'Timer stopped.' };
    }
    if (dish && /^(ingredients|list ingredients|what ingredients do i need)$/.test(s))
      return { reply: 'For ' + servings + ', you need ' + scaled(dish, servings).join(', ') + '.' };
    if (current && portions(s) && !/recipe|breakfast|lunch|dinner/.test(s)) {
      if (dish) {
        setServings(n);
        window.history.replaceState(
          null,
          '',
          '#' + tab + '/' + dish.id + '/' + n + (cook ? '/' + step : ''),
        );
      } else setCount(n);
      return {
        reply: 'For ' + n + ', use ' + scaled(current, n).join(', ') + '.',
        suggestion: dish ? undefined : current,
        n,
      };
    }
    const requestId = activeTurn.current;
    const model = await getIndex();
    if (requestId !== activeTurn.current) return { reply: '' };
    const follow =
      !!last &&
      swapping.test(last.question.toLowerCase()) &&
      s.split(' ').length <= 4 &&
      !other.test(s) &&
      !/(time|step|how|recipe)/.test(s);
    const question = follow && !swapping.test(s) ? 'swap ' + s : s;
    const constrainedRecipe =
      /recipe|suggest|breakfast|lunch|dinner|meal/.test(s) && /without|avoid|excluding/.test(s);
    const wantsHelp =
      (swapping.test(question) && !constrainedRecipe) ||
      /too |how (do|can|much|long|many)|ingredients|fix|burn|salty|stuck|problem|thicken|watery|soggy|bland|sour|why|step/.test(
        s,
      );
    if (!limited && !wantsHelp && (!dish || other.test(s) || /suggest|recommend/.test(s))) {
      const options = other.test(s)
        ? candidates.filter((x) => catalog.includes(x) && x !== current)
        : recommend(s, catalog, data.pantry, model);
      const found = options[0];
      if (found) {
        setSuggested(found);
        setCandidates(options.slice(1));
        setCount(n);
        if (modal !== 'Ask Sira' || dish) open(found, n);
        setSource('Sira · Recipe finder');
        return {
          reply:
            found.summary +
            ' Ready in ' +
            found.minutes +
            ' minutes. Say “start cooking” or ask for another option.',
          suggestion: found,
          n,
        };
      }
      if (other.test(s))
        return { reply: 'That’s the last match. Try a different ingredient or a longer cooking time.' };
      if (/recipe|suggest|breakfast|lunch|dinner|\d+\s*min|something with/.test(s))
        return { reply: 'I couldn’t find a recipe that fits. Try more time or a different ingredient.' };
      if (/pantry|on hand/.test(s))
        return {
          reply:
            'I couldn’t match your pantry. Add ingredients like rice or tomato in My Kitchen, then try again.',
        };
    }
    if (limited && !current && !wantsHelp)
      return {
        reply:
          'Recommendations are paused for your saved restrictions. You can review the full ingredients in Explore or ask me a cooking question.',
      };
    const history = turns.slice(-3).map(({ question, reply }) => ({ question, reply }));
    if (device && ai) {
      try {
        const answer = await deviceAnswer(text, current, step, n, history);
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
          body: JSON.stringify({ text, id: current?.id, step, servings: n, history }),
        });
        if (response.ok) {
          const answer = await response.json();
          setSource('Sira AI');
          return { reply: String(answer.reply) };
        }
      } catch {}
      setSource('AI unavailable · Local guide');
    } else setSource(model ? 'Sira · On-device matching' : 'Sira · Local guide');
    return { reply: guide(question, current, Math.max(0, step), n, model) };
  }
  const voice = useHomeVoice(command, preferences?.language ?? 'en-IN');
  useEffect(() => {
    if (voice.error) setModal('Ask Sira');
  }, [voice.error]);
  function gestureAdvance(by: number) {
    const instruction = advance(by);
    if (voice.enabled && instruction) voice.read(instruction);
  }
  function ask(s: string) {
    if (!s.trim()) return;
    setModal('Ask Sira');
    setDraft('');
    void voice.command(s, voice.enabled);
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
      <div className={'recipes ' + (tab === 'kitchen' ? 'collection' : '')}>
        {list.map((d) => (
          <article key={d.id}>
            <button className="card" onClick={() => open(d)}>
              <img className={plated(d) ? 'cutout' : ''} src={photo(d)} alt="" loading="lazy" />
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
        <span className="servingLabel">Servings</span>
        <button
          disabled={servings <= 1}
          aria-label="Decrease servings"
          onClick={() => navigate(tab, dish, servings - 1, -1, true)}
        >
          <Minus />
        </button>
        {servings}
        <span className="wide"> serving{servings === 1 ? '' : 's'}</span>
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
    : modal === 'Ask Sira' && ideas.length
      ? ['Paneer butter masala', 'Palak Paneer']
      : modal === 'Ask Sira' && suggested
        ? ['Start cooking', 'Another option', 'Ingredients for four']
        : modal === 'Ask Sira'
          ? ['Dinner in 20 minutes', 'Use my pantry', 'My sauce is too salty']
          : [
              'A quick dinner for two',
              features.some((d) => d.id === 'matar')
                ? 'Something with paneer'
                : 'Something with chickpeas',
            ];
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
    <main className="zk" data-view={cook ? 'cook' : dish ? 'recipe' : tab} aria-busy={!ready || splash}>
      {splash && (
        <button className="launch" onClick={() => setSplash(false)} aria-label="Open Zest">
          <BrandLogo />
        </button>
      )}
      <header>
        <div className="shell between">
          <button className="logo" onClick={() => navigate('sira')}>
            <BrandLogo />
          </button>
          {!dish && (
            <div className="phoneTitle">
              {home ? (
                <>
                  <h2>{greeting(hour)}</h2>
                  <span>{who || 'Home cook'}</span>
                </>
              ) : (
                <h1>{tab === 'meal-plan' ? 'Meal Planner' : pageTitle}</h1>
              )}
            </div>
          )}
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

      {voice.enabled && voice.heard && voice.reply && !modal && !cook && (
        <button className="voiceTranscript" onClick={() => setModal('Ask Sira')}>
          <AudioLines />
          <span>{voice.reply}</span>
        </button>
      )}
      <div className="shell content">
        {limited && (
          <p className="panel">
            Personal recommendations are paused. These recipes are unscreened. Check every ingredient
            against your dietary restrictions.
          </p>
        )}
        {cook && dish ? (
          <Cooking
            dish={dish}
            step={step}
            servings={servings}
            exit={() => navigate(tab, dish, servings, -1, true)}
            advance={gestureAdvance}
            talk={() => ask('Help with this step')}
            mic={mic}
            enabled={voice.enabled}
            status={voiceLabels[voice.state]}
            read={() => voice.read(dish.steps[step])}
            timer={(seconds) => {
              if (seconds && !timer.bar) timer.start(seconds);
              else setModal('Set timer');
            }}
          />
        ) : home ? (
          <>
            <MobileHome
              index={index}
              select={setIndex}
              features={features}
              ask={ask}
              chat={() => setModal('Ask Sira')}
              enabled={voice.enabled}
              status={voiceLabels[voice.state]}
              mic={mic}
              open={open}
              limited={!!limited}
              ideas={ideas}
              dismiss={() => setIdeas([])}
            />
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
              <section
                className={'feature ' + (plated(hero) ? 'plated' : '')}
                {...swipe}
                aria-label="Featured recipes"
              >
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
          <section className="stack recipeView">
            <div className="between recipeHead">
              <button className="text" aria-label="Back to recipes" onClick={() => navigate(tab)}>
                <ArrowLeft />
                <span className="wide">{pageTitle}</span>
              </button>
              <div className="phoneMeta row">
                <Clock3 />
                {dish.minutes} min <i />
                {difficulty(dish)} Lvl
              </div>
              <button aria-label="Share recipe" className="text" onClick={() => share(dish)}>
                <Share2 />
                <span className="wide">Share</span>
              </button>
              <button className="text wide" onClick={() => setModal('Ask Sira')}>
                <Sparkles />
                Ask Sira
              </button>
            </div>
            <div className={cook ? 'detail cooking' : 'detail'}>
              <div className={'detailPhoto ' + (plated(dish) ? 'plated' : '')}>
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
                <>
                  <p className="wide">{dish.summary}</p>
                  {counter()}
                  <div className="row wrap">
                    <button className="primary wide" onClick={() => gestureAdvance(1)}>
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
                  <div className="ingredientList">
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
                    {dish.allergens && 'Contains ' + dish.allergens + '. '}Check labels and cross-contact
                    risks before cooking.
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
                <div className="phoneActions">
                  <button className="secondary" onClick={() => save(dish)}>
                    {data.saved.includes(dish.id) ? 'Saved' : 'Save'}
                  </button>
                  <button className="primary" onClick={() => gestureAdvance(1)}>
                    Start cooking
                  </button>
                </div>
                <button
                  className="phoneMic circle orange"
                  aria-label={voice.enabled ? 'Mute microphone' : 'Enable microphone'}
                  onClick={mic}
                >
                  {voice.enabled ? <MicOff /> : <Mic />}
                </button>
              </div>
            </div>
          </section>
        ) : (
          <section className="stack">
            <h1 className="wide">{tab === 'meal-plan' ? 'Meal Planner' : pageTitle}</h1>
            {tab === 'explore' ? (
              <>
                <form className="ask row" onSubmit={(e) => e.preventDefault()}>
                  <Search />
                  <input
                    aria-label="Search recipes"
                    value={query}
                    placeholder="Search dishes or ingredients"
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
                <div className="between">
                  <small>
                    {results.length} recipes{stocks ? ' using your pantry' : ''}
                  </small>
                  <button className="text" onClick={mic}>
                    <Mic />
                    {voice.enabled ? 'Mute' : 'Voice search'}
                  </button>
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
              <Planner
                days={days}
                date={pickedDate}
                today={today}
                changeWeek={changeWeek}
                setDate={setDate}
                meals={data.plan}
                catalog={catalog}
                pantry={data.pantry}
                update={(plan) => update({ plan })}
                add={(s) => {
                  setSlot(s);
                  setModal('Add a recipe');
                }}
                open={open}
                shop={shop}
                limited={!!limited}
              />
            ) : (
              <>
                {resume && (
                  <button
                    className="planBanner resume"
                    onClick={() => navigate(tab, lookup(resume.id), resume.n, resume.step)}
                  >
                    <span>
                      Pick up where you left off
                      <small>
                        {lookup(resume.id)?.title} · Step {resume.step + 1} of{' '}
                        {lookup(resume.id)?.steps.length}
                      </small>
                    </span>
                    <ChevronRight />
                  </button>
                )}
                <div className="row wrap collections">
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
              <a className="pill" href="/welcome">
                <AudioLines />
                {preferences ? 'Update cooking preferences' : 'Get to know Sira'}
              </a>
              {guestPreferences && (
                <button
                  className="text"
                  onClick={() => {
                    localStorage.removeItem('zest-preferences');
                    setGuestPreferences(null);
                    setIndex(0);
                  }}
                >
                  Clear cooking preferences
                </button>
              )}
              {preferences?.diet !== 'vegan' && (
                <label className="check">
                  <input
                    type="checkbox"
                    checked={data.vegan}
                    onChange={() => {
                      setIndex(0);
                      setIdeas([]);
                      setSuggested(undefined);
                      setCandidates([]);
                      update({ vegan: !data.vegan });
                    }}
                  />
                  Show vegan recipes only in discovery
                </label>
              )}
              <button className="pill" onClick={mic}>
                {voice.enabled ? 'Turn off microphone' : 'Enable voice commands'}
              </button>
              {liveOption}
              {userId ? (
                <form action={signOut}>
                  <button className="text">Sign out</button>
                </form>
              ) : canSignIn ? (
                <a className="text" href="/auth">
                  Sign in or create account
                </a>
              ) : (
                <small>Your guest kitchen stays on this device.</small>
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
                disabled={checkingMic}
                onClick={() => {
                  close();
                  void voice.start();
                }}
              >
                <Mic />
                Enable microphone
              </button>
              <MicCheck onBusy={setCheckingMic} />
              {aiChoice}
              {liveOption}
              <small>
                Try “Something with paneer”, “Start cooking”, “Next step” or “Set a timer for two
                minutes”. After a pause, say “Hey Sira” with your command.
              </small>
            </>
          ) : modal === 'Voice companion' ? (
            <RealtimePilot
              enabled={!!liveEnabled}
              onClose={close}
              dish={dish ?? suggested}
              step={step}
              servings={dish ? servings : count}
            />
          ) : modal === 'Ask Sira' ? (
            <>
              {dish && (
                <b>
                  {dish.title} {cook ? '· Step ' + (step + 1) : ''}
                </b>
              )}
              {aiChoice}
              {liveOption}
              <Conversation
                turns={turns}
                pending={voice.state === 'processing' ? voice.heard : ''}
                error={voice.error}
                open={open}
                current={dish}
              />
              {turns.length > 0 && (
                <div className="between">
                  <small>{source || 'Sira'}</small>
                  <button
                    className="text"
                    onClick={() => {
                      activeTurn.current++;
                      setTurns([]);
                      setSuggested(undefined);
                      setCandidates([]);
                      setIdeas([]);
                      setCount(2);
                      setSource('');
                      setDraft('');
                    }}
                  >
                    New chat
                  </button>
                </div>
              )}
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
                    setWeek(
                      Math.floor((Date.parse(e.target.value) - Date.parse(day(monday))) / 604800000),
                    );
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
              {[...catalog]
                .sort((a, b) => Number(b.meal === slot) - Number(a.meal === slot))
                .map((d) => (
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
          className="primary"
          onClick={() =>
            update({
              pantry: Array.from(
                new Set([
                  ...data.pantry,
                  ...data.checked.map((i) =>
                    i.replace(/^\d+(?:\.\d+)?\s+(?:(?:g|ml|tbsp|tsp)\s+)?/i, ''),
                  ),
                ]),
              ),
              shopping: list.filter((i) => !data.checked.includes(i)),
              checked: [],
            })
          }
        >
          Move purchased to pantry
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
