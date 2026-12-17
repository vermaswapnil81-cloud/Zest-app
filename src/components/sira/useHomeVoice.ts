'use client';
import { useEffect, useRef, useState } from 'react';
import { startWakeListener } from '@/lib/sira/wake-word';
import type { VoiceState } from '@/lib/voice-state';
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  abort: () => void;
};
type Ctor = new () => Recognition;
export function useHomeVoice(
  onCommand: (
    text: string,
  ) =>
    { reply: string; mode?: 'standby' | 'mute' } | Promise<{ reply: string; mode?: 'standby' | 'mute' }>,
  language: string,
) {
  const [state, setState] = useState<VoiceState>('idle'),
    [enabled, setEnabled] = useState(false),
    [error, setError] = useState(''),
    [heard, setHeard] = useState(''),
    [reply, setReply] = useState('');
  const active = useRef(false),
    alive = useRef(false),
    epoch = useRef(0),
    wake = useRef<(() => void) | null>(null),
    recognition = useRef<Recognition | null>(null),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null),
    handler = useRef(onCommand);
  handler.current = onCommand;
  function clear() {
    epoch.current++;
    wake.current?.();
    wake.current = null;
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    const r = recognition.current;
    recognition.current = null;
    if (r) {
      r.onresult = null;
      r.onerror = null;
      r.onend = null;
      try {
        r.abort();
      } catch {}
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
  }
  function off() {
    active.current = false;
    clear();
    if (alive.current) {
      setEnabled(false);
      setState('muted');
    }
  }
  useEffect(() => {
    alive.current = true;
    const hide = () => {
      if (document.hidden) off();
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      alive.current = false;
      active.current = false;
      clear();
      document.removeEventListener('visibilitychange', hide);
    };
  }, []);
  function fail(message: string) {
    off();
    if (alive.current) setError(message);
  }
  function standby() {
    if (!active.current || !alive.current || document.hidden) return;
    clear();
    setState('standby');
    wake.current = startWakeListener({
      language: language === 'hi-IN' ? 'hi-IN' : 'en-IN',
      onListening: () => {
        if (active.current) setState('standby');
      },
      onWake: () => {
        if (!active.current || document.hidden) return;
        wake.current = null;
        speak('I’m listening. What would you like to do?', listen);
      },
      onError: fail,
    });
  }
  function speak(text: string, next: () => void) {
    clear();
    const id = epoch.current;
    if (!active.current || !alive.current || document.hidden) return;
    if (!('speechSynthesis' in window)) {
      fail('Voice playback is unavailable. Use text commands.');
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = language === 'hi-IN' ? 'hi-IN' : 'en-IN';
    u.rate = 0.96;
    let done = false;
    function finish(ok: boolean) {
      if (done || id !== epoch.current || !alive.current) return;
      done = true;
      if (timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
      }
      if (!ok) {
        fail('Voice playback stopped. Enable Sira again or use text.');
        return;
      }
      timer.current = setTimeout(() => {
        timer.current = null;
        if (id === epoch.current && active.current) next();
      }, 250);
    }
    u.onend = () => finish(true);
    u.onerror = () => finish(false);
    setState('assistant_speaking');
    timer.current = setTimeout(() => finish(false), 45000);
    try {
      window.speechSynthesis.speak(u);
    } catch {
      finish(false);
    }
  }
  async function command(text: string, spoken = false) {
    const value = text.trim().slice(0, 300);
    if (!value) return;
    clear();
    setHeard(value);
    setError('');
    setState('processing');
    const turn = epoch.current;
    setReply('');
    const outcome = await handler.current(value);
    if (turn !== epoch.current || !alive.current) return;
    setReply(outcome.reply);
    if (outcome.mode === 'mute') {
      off();
      return;
    }
    if (active.current && spoken) speak(outcome.reply, outcome.mode === 'standby' ? standby : listen);
    else if (active.current) standby();
    else setState('idle');
  }
  function listen() {
    if (!active.current || !alive.current || document.hidden) return;
    clear();
    const id = epoch.current;
    const w = window as unknown as { SpeechRecognition?: Ctor; webkitSpeechRecognition?: Ctor };
    const C = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!C) {
      fail('Speech recognition is not supported by this browser.');
      return;
    }
    const r = new C();
    recognition.current = r;
    r.lang = language === 'en-IN' ? 'en-IN' : 'hi-IN';
    r.continuous = false;
    r.interimResults = false;
    let text = '',
      errorCode = '';
    r.onresult = (e) => {
      if (id === epoch.current) text = e.results[0]?.[0]?.transcript ?? '';
    };
    r.onerror = (e) => {
      errorCode = e.error ?? 'unknown';
    };
    r.onend = () => {
      if (id !== epoch.current || recognition.current !== r) return;
      recognition.current = null;
      if (timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
      }
      if (text && !errorCode) command(text, true);
      else if (!errorCode || errorCode === 'no-speech') standby();
      else fail('Microphone or speech service unavailable.');
    };
    try {
      r.start();
      setState('listening');
      timer.current = setTimeout(() => {
        if (id === epoch.current) standby();
      }, 15000);
    } catch {
      fail('Unable to start listening. Try again.');
    }
  }
  async function start(askPermission = true) {
    if (active.current) return;
    clear();
    const id = epoch.current;
    setError('');
    setState('connecting');
    try {
      const w = window as unknown as { SpeechRecognition?: Ctor; webkitSpeechRecognition?: Ctor };
      if (!w.SpeechRecognition && !w.webkitSpeechRecognition) throw Error('unsupported');
      if (!('speechSynthesis' in window)) throw Error('unsupported');
      if (askPermission) {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true },
        });
        stream.getTracks().forEach((t) => t.stop());
      }
      if (id !== epoch.current || !alive.current || document.hidden) return;
      active.current = true;
      setEnabled(true);
      listen();
    } catch {
      if (id === epoch.current && alive.current)
        fail('Voice wake-up is unavailable. Check microphone permission or use text.');
    }
  }
  return { state, enabled, error, heard, reply, start, off, command, listen };
}
