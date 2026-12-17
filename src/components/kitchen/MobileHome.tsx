import { useState } from 'react';
import { AudioLines, Clock3, Mic, MicOff, Users, ChevronLeft } from 'lucide-react';
import { photo, plated, difficulty, type Dish } from '@/lib/recipes/catalog';
import { useSwipe } from './controls';
type Props = {
  features: Dish[];
  index: number;
  select: (n: number) => void;
  open: (dish: Dish) => void;
  ask: (q: string) => void;
  mic: () => void;
  chat: () => void;
  enabled: boolean;
  status: string;
  limited: boolean;
  ideas: Dish[];
  dismiss: () => void;
};
export function MobileHome({
  features,
  index,
  select,
  open,
  ask,
  mic,
  chat,
  enabled,
  status,
  limited,
  ideas,
  dismiss,
}: Props) {
  const position = index % features.length;
  const dish = features[position];
  const swipe = useSwipe((n) => select((position + n + features.length) % features.length));
  const [pressed, setPressed] = useState(false);
  const showing = ideas.length > 0;
  return (
    <section className="phoneHome">
      <h1>
        What are we cooking
        <br /> today?
      </h1>
      <button className="voiceOrb" aria-label="Talk to Sira" onClick={chat} data-active={enabled}>
        <AudioLines />
      </button>
      {showing ? (
        <div className="choices">
          <button className="text" onClick={dismiss}>
            <ChevronLeft />
            Back to ideas
          </button>
          <h3>Here are two ideas. Say the number or the name to open one.</h3>
          {ideas.map((d) => (
            <button key={d.id} className="line" onClick={() => open(d)}>
              <img alt="" src={photo(d)} />
              <span>
                {d.title}
                <small>
                  <Clock3 />
                  {d.minutes} min <i /> {difficulty(d)} Lvl
                </small>
              </span>
            </button>
          ))}
        </div>
      ) : (
        <>
          <section className="dinner">
            <h2>{limited ? 'Dinner recipes' : 'Popular for dinner'}</h2>
            <div {...swipe} className="featurePhone" aria-label="Featured recipes">
              <div>
                <h3>{dish.title}</h3>
                <span className="row">
                  <Clock3 />
                  {dish.minutes} min <Users />2 servings
                </span>
                <button className="primary" onClick={() => open(dish)}>
                  Try this recipe
                </button>
              </div>
              <button className="plate" aria-label={'Open ' + dish.title} onClick={() => open(dish)}>
                <img
                  key={dish.id}
                  draggable={false}
                  className={plated(dish) ? 'cutout' : ''}
                  src={photo(dish)}
                  alt=""
                />
              </button>
            </div>
            <div className="pagination">
              {features.map((d, i) => (
                <button
                  aria-label={'Show ' + d.title}
                  aria-pressed={i === position}
                  onClick={() => select(i)}
                  key={d.id}
                >
                  <span />
                </button>
              ))}
            </div>
          </section>
          <section className="say">
            <h2>Try saying</h2>
            {[
              features.some((d) => d.id === 'matar')
                ? 'Something with paneer'
                : 'Something with chickpeas',
              'A quick dinner for two',
            ].map((q) => (
              <button
                className="speech"
                key={q}
                onClick={() => {
                  setPressed(true);
                  ask(q);
                  setTimeout(() => setPressed(false), 500);
                }}
              >
                “{q}”
              </button>
            ))}
          </section>
        </>
      )}
      <div className="voiceFooter">
        <button onClick={chat}>
          <i />
          {enabled ? status : pressed ? 'Thinking…' : 'Type to Sira'}
        </button>
        <button
          className="circle orange"
          aria-label={enabled ? 'Mute microphone' : 'Enable microphone'}
          onClick={mic}
        >
          {enabled ? <MicOff /> : <Mic />}
        </button>
      </div>
    </section>
  );
}
