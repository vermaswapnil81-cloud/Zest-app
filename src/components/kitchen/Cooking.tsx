import { StepFigure, StepPicture } from './StepPicture';
import { useEffect, useState, useRef } from 'react';
import { ArrowRight, Check, AudioLines, X, List, Mic, MicOff, Volume2, Timer } from 'lucide-react';
import { scaled, stepDuration, type Dish } from '@/lib/recipes/catalog';
import { Sheet, useSwipe } from './controls';

type Props = {
  dish: Dish;
  step: number;
  servings: number;
  exit: () => void;
  advance: (n: number) => void;
  talk: () => void;
  mic: () => void;
  enabled: boolean;
  status: string;
  expand: () => void;
  read: () => void;
  timer: (seconds: number) => void;
};
export function Cooking({
  dish,
  step,
  servings,
  exit,
  advance,
  talk,
  mic,
  enabled,
  status,
  expand,
  read,
  timer,
}: Props) {
  const [show, setShow] = useState(false);
  const previous = useRef(step);
  useEffect(() => {
    previous.current = step;
    setShow(false);
  }, [step]);
  const more = step + 1 < dish.steps.length;
  const seconds = stepDuration(dish, step);
  const swipe = useSwipe((n) => {
    if (n === 1 ? more : step > 0) advance(n);
  });
  useEffect(() => {
    let active = true,
      lock: WakeLockSentinel | undefined;
    async function keepAwake() {
      if (!document.hidden && navigator.wakeLock) {
        try {
          const next = await navigator.wakeLock.request('screen');
          if (active) lock = next;
          else await next.release();
        } catch {
          /* Low power mode can prevent a lock. */
        }
      }
    }
    void keepAwake();
    document.addEventListener('visibilitychange', keepAwake);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', keepAwake);
      void lock?.release();
    };
  }, []);
  return (
    <section className="lesson" {...swipe}>
      <div className="between lessonHead">
        <button aria-label="Exit cooking" onClick={exit}>
          <X />
        </button>
        <b>
          Step {step + 1} of {dish.steps.length}
        </b>
        <button aria-label="See ingredients and steps" onClick={() => setShow(true)}>
          <List />
        </button>
      </div>
      <div
        role="progressbar"
        aria-label="Cooking progress"
        aria-valuenow={step + 1}
        aria-valuemin={0}
        aria-valuemax={dish.steps.length}
        className="stepProgress"
      >
        {dish.steps.map((_, i) => (
          <i key={i} data-filled={i <= step} />
        ))}
      </div>
      <div className="steps">
        <div className="between">
          <h2>{dish.title}</h2>
          <button aria-label="Read step aloud" onClick={read}>
            <Volume2 />
          </button>
        </div>
        <div key={step} className={step < previous.current ? 'stepIn backwards' : 'stepIn'}>
          <StepFigure dish={dish} index={step} expand={expand} />
        </div>
        <p key={'instruction' + step} aria-live="polite">
          {dish.steps[step]}
        </p>
        <div className="timerChoice">
          <button className="secondary" onClick={() => timer(seconds)}>
            {seconds
              ? 'Start ' +
                Math.floor(seconds / 60) +
                ':' +
                String(seconds % 60).padStart(2, '0') +
                ' timer'
              : 'Set timer'}
          </button>
          {seconds > 0 && (
            <button className="circle" aria-label="Set timer" onClick={() => timer(0)}>
              <Timer />
            </button>
          )}
        </div>
      </div>
      <div className="guide">
        <button
          className="voiceOrb"
          aria-label={enabled ? 'Turn off microphone' : 'Enable microphone'}
          data-active={enabled}
          onClick={mic}
        >
          {enabled ? <MicOff /> : <AudioLines />}
        </button>
        <button className="text" onClick={talk}>
          I’m stuck
        </button>
      </div>
      {enabled && (
        <p className="gesture" role="status">
          {status}
        </p>
      )}
      <p className="gesture">
        Swipe ← → for steps, or say <b>“next”, “repeat”, “set a timer”</b> with the mic on.
      </p>
      <div className="lessonActions">
        <button className="secondary" onClick={() => (step ? advance(-1) : exit())}>
          Back
        </button>
        <button
          className="primary"
          aria-label={more ? 'Next step' : 'Finish cooking'}
          onClick={() => advance(1)}
        >
          {more ? (
            <>
              Next <ArrowRight />
            </>
          ) : (
            <>
              Finish <Check />
            </>
          )}
        </button>
      </div>
      {show && (
        <Sheet title={dish.title} close={() => setShow(false)}>
          <b>Ingredients for {servings}</b>
          <ul>
            {scaled(dish, servings).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <h3>All steps</h3>
          <ol className="stepList">
            {dish.steps.map((item, i) => (
              <li key={item} aria-current={i === step ? 'step' : undefined}>
                <button
                  onClick={() => {
                    setShow(false);
                    if (i !== step) advance(i - step);
                  }}
                >
                  <StepPicture dish={dish} index={i} thumbnail />
                  <span>
                    <b>Step {i + 1}</b>
                    {item}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </Sheet>
      )}
    </section>
  );
}
