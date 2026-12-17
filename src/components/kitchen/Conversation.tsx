import { useEffect, useRef } from 'react';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { photo, type Dish } from '@/lib/recipes/catalog';
import { Orb } from './controls';

export type Turn = { question: string; reply: string; dish?: Dish; count?: number };
export function Conversation({
  turns,
  pending,
  error,
  open,
  current,
}: {
  turns: Turn[];
  pending: string;
  error: string;
  open: (d: Dish, n: number) => void;
  current?: Dish;
}) {
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [turns, pending, error]);
  return (
    <div ref={log} className="thread" role="log" aria-label="Conversation with Sira">
      {!turns.length && !pending && (
        <div className="welcome">
          <Orb active={false} />
          <h3>{current ? 'Cooking ' + current.title + '?' : 'Hi, I’m Sira.'}</h3>
          <p>
            {current
              ? 'Tell me where you’re stuck. I can explain a step, suggest ingredient swaps or help balance the flavors.'
              : 'Tell me what’s in your kitchen or how much time you have. I’ll help you pick a dish and cook it step by step.'}
          </p>
        </div>
      )}
      {turns.map(({ question, reply, dish, count }, i) => (
        <div className="exchange" key={i}>
          <div className="bubble">{question}</div>
          <div className="response">
            <Sparkles />
            <div>
              <p>{reply}</p>
              {dish && (
                <button className="line suggestion" onClick={() => open(dish, count ?? 2)}>
                  <img src={photo(dish)} alt="" />
                  <span>
                    {dish.title}
                    <small>
                      {dish.minutes} min · Serves {count ?? 2}
                    </small>
                  </span>
                  <ArrowUpRight />
                </button>
              )}
            </div>
          </div>
        </div>
      ))}
      {pending && (
        <div className="exchange">
          <div className="bubble">{pending}</div>
          <p>Thinking…</p>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
