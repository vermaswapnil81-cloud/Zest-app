'use client';
import { useEffect, useRef, useState, type ReactNode, type PointerEvent } from 'react';
import { X, Pause, Play, Timer, Plus } from 'lucide-react';

export function Sheet({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <section className="stack">
        <div className="between">
          <h2>{title}</h2>
          <button className="circle" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  );
}

export function useSwipe(move: (offset: number) => void) {
  const origin = useRef<{ x: number; y: number } | null>(null),
    block = useRef(false);
  return {
    onPointerDown(e: PointerEvent) {
      block.current = false;
      if (!e.isPrimary) return;
      origin.current = { x: e.clientX, y: e.clientY };
    },
    onPointerCancel() {
      origin.current = null;
    },
    onPointerUp(e: PointerEvent) {
      if (!origin.current) return;
      const dx = e.clientX - origin.current.x,
        dy = e.clientY - origin.current.y;
      origin.current = null;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        block.current = true;
        move(dx < 0 ? 1 : -1);
      }
    },
    onClickCapture(e: React.MouseEvent) {
      if (block.current && e.detail) {
        e.stopPropagation();
        block.current = false;
      }
    },
  };
}

export function useTimer() {
  const [end, setEnd] = useState(0),
    [now, setNow] = useState(0),
    [paused, setPaused] = useState(0);
  const remaining = paused || Math.max(0, Math.ceil((end - now) / 1000));
  const done = end > 0 && !remaining;
  useEffect(() => {
    setNow(Date.now());
    try {
      const stored = Number(sessionStorage.getItem('zest-timer')) || 0;
      if (stored < 0) setPaused(-stored);
      else setEnd(stored);
    } catch {
      /* Private browsing can disable storage. */
    }
  }, []);
  useEffect(() => {
    if (!end || done) return;
    const interval = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(interval);
  }, [end, done]);
  useEffect(() => {
    if (done) {
      navigator.vibrate?.([250, 150, 250]);
      window.speechSynthesis?.speak(new SpeechSynthesisUtterance('Your timer is done'));
    }
  }, [done]);
  function persist(value: number) {
    try {
      sessionStorage.setItem('zest-timer', String(value));
    } catch {
      /* Use memory only. */
    }
  }
  function start(seconds: number) {
    const n = Date.now(),
      next = seconds ? n + seconds * 1000 : 0;
    setNow(n);
    setEnd(next);
    setPaused(0);
    persist(next);
  }
  const bar = !!(end || paused) && (
    <div className="timer row">
      <Timer size={18} />
      <b role="timer">
        {done
          ? 'Time’s up!'
          : Math.floor(remaining / 60) + ':' + String(remaining % 60).padStart(2, '0')}
      </b>
      {!done && (
        <button
          aria-label={paused ? 'Resume timer' : 'Pause timer'}
          onClick={() => {
            if (paused) start(paused);
            else {
              start(0);
              setPaused(remaining);
              persist(-remaining);
            }
          }}
        >
          {paused ? <Play /> : <Pause />}
        </button>
      )}
      <button onClick={() => start(remaining + 60)}>
        <Plus size={14} />1 min
      </button>
      <button aria-label="Dismiss timer" onClick={() => start(0)}>
        <X />
      </button>
    </div>
  );
  return { bar, start };
}

export function Orb({ active }: { active: boolean }) {
  return (
    <span aria-hidden="true" className={'orb ' + (active ? 'pulse' : '')}>
      <svg viewBox="0 0 160 160">
        {Array.from({ length: 25 }, (_, i) => (
          <path
            fill="none"
            stroke="#fff"
            strokeOpacity={0.32 + i * 0.023}
            strokeWidth=".9"
            key={i}
            d={`M 1 82 C 28 ${63 + i * 2}, 41 ${38 + i * 4}, 77 80 S 128 ${128 - i * 4},159 78`}
          />
        ))}
      </svg>
    </span>
  );
}
