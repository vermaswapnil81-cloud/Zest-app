'use client';
import { continueVoice, takeVoice } from '@/lib/sira/voice-transition';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Mic, Info, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { signOut } from '@/app/auth/actions';
import { completeSetup } from '@/app/setup/actions';
import { initialDialog, advance, prompt, type Dialog } from '@/lib/sira/setup-dialog';
import { SiraOrb } from './SiraOrb';
import { VoiceStatus } from './VoiceStatus';
import type { VoiceState } from '@/lib/voice-state';
import { startWakeListener } from '@/lib/sira/wake-word';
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
type RecognitionCtor = new () => Recognition;
type Mode = 'intro' | 'voice' | 'text';
type Message = { role: 'Sira' | 'You'; text: string };
export function GuidedSetup({ name, guest = false }: { name: string; guest?: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('intro'),
    [dialog, setDialog] = useState<Dialog>(initialDialog),
    [state, setState] = useState<VoiceState>('idle'),
    [messages, setMessages] = useState<Message[]>([]),
    [error, setError] = useState(''),
    [draft, setDraft] = useState(''),
    [busy, setBusy] = useState(false),
    [paused, setPaused] = useState(false),
    [wakeArmed, setWakeArmed] = useState(false);
  const current = useRef<Dialog>(initialDialog()),
    activeMode = useRef<Mode>('intro'),
    recognition = useRef<Recognition | null>(null),
    epoch = useRef(0),
    alive = useRef(true),
    saving = useRef(false),
    enabled = useRef(false),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null),
    turn = useRef(false),
    wakeStop = useRef<(() => void) | null>(null);
  function add(role: Message['role'], text: string) {
    if (alive.current) setMessages((m) => [...m.slice(-19), { role, text }]);
  }
  function clear() {
    epoch.current++;
    turn.current = false;
    wakeStop.current?.();
    wakeStop.current = null;
    setWakeArmed(false);
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    const r = recognition.current;
    recognition.current = null;
    if (r) {
      r.onend = null;
      r.onerror = null;
      r.onresult = null;
      try {
        r.abort();
      } catch {}
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
  }
  function stop() {
    enabled.current = false;
    clear();
    setPaused(true);
    setState('muted');
  }
  useEffect(() => {
    alive.current = true;
    const resumeVoice = setTimeout(() => {
      if (activeMode.current === 'intro' && takeVoice('preferences')) beginVoice();
    }, 0);
    const hide = () => {
      if (document.hidden && activeMode.current === 'voice') stop();
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      clearTimeout(resumeVoice);
      alive.current = false;
      enabled.current = false;
      clear();
      document.removeEventListener('visibilitychange', hide);
    };
  }, []);
  function speechCtor() {
    const w = window as unknown as {
      SpeechRecognition?: RecognitionCtor;
      webkitSpeechRecognition?: RecognitionCtor;
    };
    return w.SpeechRecognition ?? w.webkitSpeechRecognition;
  }
  function standby() {
    if (
      !alive.current ||
      !enabled.current ||
      activeMode.current !== 'voice' ||
      document.hidden ||
      saving.current
    )
      return;
    clear();
    setPaused(false);
    setState('standby');
    setError('');
    wakeStop.current = startWakeListener({
      language: current.current.preferences.language === 'hi-IN' ? 'hi-IN' : 'en-IN',
      onListening: () => {
        if (alive.current && enabled.current) {
          setWakeArmed(true);
          setState('standby');
        }
      },
      onWake: (phrase) => {
        if (!alive.current || !enabled.current || document.hidden) return;
        wakeStop.current = null;
        setWakeArmed(false);
        if (phrase) void answer(phrase);
        else ask(current.current);
      },
      onError: (message) => {
        if (alive.current) {
          stop();
          setError(message);
        }
      },
    });
  }
  function listen() {
    if (
      !alive.current ||
      !enabled.current ||
      activeMode.current !== 'voice' ||
      saving.current ||
      document.hidden
    )
      return;
    const C = speechCtor();
    if (!C) {
      stop();
      setError('Voice recognition is unavailable in this browser. Use the text conversation instead.');
      return;
    }
    const r = new C(),
      id = epoch.current;
    recognition.current = r;
    r.lang = current.current.preferences.language === 'en-IN' ? 'en-IN' : 'hi-IN';
    r.continuous = false;
    r.interimResults = false;
    let heard = '',
      failure = '';
    r.onresult = (e) => {
      if (id === epoch.current && recognition.current === r)
        heard = e.results[0]?.[0]?.transcript?.trim() ?? '';
    };
    r.onerror = (e) => {
      failure = e.error ?? 'unknown';
    };
    r.onend = () => {
      if (id !== epoch.current || recognition.current !== r) return;
      recognition.current = null;
      if (timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
      }
      if (heard && !failure) {
        void answer(heard);
        return;
      }
      if (!failure || failure === 'no-speech') {
        standby();
        return;
      }
      stop();
      setError('Microphone or speech service unavailable. Resume or use text.');
    };
    try {
      r.start();
      setState('listening');
      timer.current = setTimeout(() => {
        if (recognition.current === r) {
          standby();
        }
      }, 15000);
    } catch {
      stop();
      setError('Voice recognition could not start. Try again or use text.');
    }
  }
  function say(text: string, after: () => void) {
    clear();
    const id = epoch.current;
    if (activeMode.current !== 'voice' || !enabled.current || !alive.current || document.hidden) {
      setState('idle');
      return;
    }
    if (!('speechSynthesis' in window)) {
      stop();
      setError('Spoken playback is not available here. Use the text conversation.');
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = current.current.preferences.language === 'en-IN' ? 'en-IN' : 'hi-IN';
    u.rate = 0.96;
    let done = false;
    const finish = (ok: boolean) => {
      if (done || id !== epoch.current || !alive.current) return;
      done = true;
      if (timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
      }
      if (!ok) {
        stop();
        setError('Voice playback stopped. Resume or use text.');
        return;
      }
      setState('ready');
      timer.current = setTimeout(() => {
        timer.current = null;
        if (id === epoch.current && enabled.current) after();
      }, 250);
    };
    u.onend = () => finish(true);
    u.onerror = () => finish(false);
    setState('assistant_speaking');
    timer.current = setTimeout(() => finish(false), 60000);
    try {
      window.speechSynthesis.speak(u);
    } catch {
      finish(false);
    }
  }
  function ask(d: Dialog, reply?: string) {
    const text = reply ?? prompt(d);
    add('Sira', text);
    if (activeMode.current === 'voice') say(text, listen);
    else setState('idle');
  }
  async function answer(raw: string) {
    const text = raw.trim().slice(0, 300);
    if (!text || turn.current || saving.current || !alive.current) return;
    clear();
    turn.current = true;
    setError('');
    add('You', text);
    setState('processing');
    if (
      activeMode.current === 'voice' &&
      /^(go to sleep|sleep|wait|take a break|सो जाओ|रुको)[.! ]*$/i.test(text)
    ) {
      turn.current = false;
      add('Sira', 'Say Hey Sira when you’re ready.');
      say('Say Hey Sira when you’re ready.', standby);
      return;
    }
    if (
      activeMode.current === 'voice' &&
      /^(stop listening|mute|mute microphone|microphone off)[.! ]*$/i.test(text)
    ) {
      stop();
      return;
    }
    if (/^(go home|back to kitchen|exit setup|cancel setup)[.! ]*$/i.test(text)) {
      if (enabled.current) continueVoice('kitchen');
      stop();
      router.replace(guest ? '/' : '/home');
      return;
    }
    const outcome = advance(current.current, text);
    current.current = outcome.dialog;
    setDialog(outcome.dialog);
    if (!outcome.save) {
      turn.current = false;
      ask(outcome.dialog, outcome.reply);
      return;
    }
    saving.current = true;
    setBusy(true);
    try {
      if (guest) localStorage.setItem('zest-preferences', JSON.stringify(outcome.dialog.preferences));
      const result = guest ? { ok: true as const } : await completeSetup(outcome.dialog.preferences);
      if (!alive.current) return;
      if (!result.ok) {
        setError(result.message);
        add('Sira', 'I couldn’t save that yet. Say confirm again to retry.');
        turn.current = false;
        saving.current = false;
        if (enabled.current) say('I couldn’t save that yet. Say confirm again to retry.', listen);
        else setState('idle');
        return;
      }
      add('Sira', 'All set! Your preferences are saved. Let’s head to your kitchen.');
      let finished = false;
      const finish = () => {
        if (!alive.current || finished) return;
        finished = true;
        if (enabled.current) continueVoice('kitchen');
        enabled.current = false;
        clear();
        router.replace(guest ? '/' : '/home');
        if (!guest) router.refresh();
      };
      if (activeMode.current === 'voice' && enabled.current) {
        say('All set! Your preferences are saved. Let’s head to your kitchen.', finish);
        setTimeout(finish, 6500);
      } else setTimeout(finish, 1100);
    } catch {
      if (alive.current) {
        setError('Unable to save. Try confirming again.');
        setState('idle');
      }
    } finally {
      saving.current = false;
      turn.current = false;
      if (alive.current) setBusy(false);
    }
  }
  async function start() {
    if (busy || saving.current) return;
    setBusy(true);
    setError('');
    if (!speechCtor() || !('speechSynthesis' in window) || !navigator.mediaDevices?.getUserMedia) {
      setError(
        'This browser does not support the required voice features. You can use the text conversation.',
      );
      setBusy(false);
      return;
    }
    clear();
    const id = epoch.current;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      stream.getTracks().forEach((t) => t.stop());
      if (!alive.current || id !== epoch.current || document.hidden) return;
      beginVoice();
    } catch {
      if (alive.current && id === epoch.current)
        setError(
          'Microphone permission was denied or unavailable. Allow microphone access or use text.',
        );
    } finally {
      if (alive.current) setBusy(false);
    }
  }
  function beginVoice() {
    activeMode.current = 'voice';
    enabled.current = true;
    setMode('voice');
    setPaused(false);
    ask(current.current);
  }
  function switchToText() {
    enabled.current = false;
    clear();
    activeMode.current = 'text';
    setMode('text');
    setState('idle');
    setPaused(false);
    setError('');
    if (mode === 'intro') setMessages([]);
    ask(current.current);
  }
  function resume() {
    if (activeMode.current !== 'voice' || saving.current) return;
    enabled.current = true;
    setPaused(false);
    setError('');
    say(prompt(current.current), listen);
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (busy || !draft.trim()) return;
    const value = draft;
    setDraft('');
    void answer(value);
  }
  const lastPrompt = [...messages].reverse().find((m) => m.role === 'Sira')?.text ?? '';
  const lastReply = [...messages].reverse().find((m) => m.role === 'You')?.text ?? '';
  const allSet = lastPrompt.startsWith('All set!');
  const hints: Record<string, string[]> = {
    language: ['English', 'Hindi', 'Hinglish'],
    experience: ['I’m a beginner', 'I cook sometimes', 'I cook a lot'],
    diet: ['I’m vegetarian', 'Vegan', 'I eat eggs', 'No preference'],
    allergy: ['No known allergies', 'I have allergies', 'I’m not sure'],
    allergy_details: ['I’m allergic to peanuts', 'I’m allergic to milk'],
    exclusions: ['None', 'I avoid mushrooms'],
    review: ['Yes, that’s right', 'Change diet', 'Change allergies', 'Start over'],
  };
  const stageLabel = allSet
    ? 'All set'
    : {
        language: 'Language',
        experience: 'Experience',
        diet: 'Diet',
        allergy: 'Allergies',
        allergy_details: 'Allergies',
        exclusions: 'Foods to avoid',
        review: 'Review',
      }[dialog.step];
  return (
    <main
      className="z-auth z-auth--m3 z-figma-setup"
      data-stage={mode === 'intro' ? 'permission' : 'conversation'}
    >
      {mode === 'intro' ? (
        <>
          <div className="z-permission-orb">
            <Mic size={40} />
          </div>
          <header className="z-permission-heading">
            <h1>Let Sira hear you</h1>
            <p>Allow microphone access to talk to Sira while you cook, or use text anytime.</p>
          </header>
          <div className="z-permission-info">
            <p>
              <Info size={22} />
              She listens while Zest is open, and you can always see when the mic is on.
            </p>
            <p>
              <ShieldCheck size={22} />
              Your browser will ask you to confirm. You can change this any time in its settings.
            </p>
            <p>
              Wake-up uses browser speech recognition, which may process nearby audio. Pause the
              microphone to stop listening.
            </p>
          </div>
          {error && (
            <p className="z-error" role="alert">
              {error}
            </p>
          )}
          {guest && (
            <p className="z-setup-note">
              Your preferences, including any allergies you enter, will stay in this browser. You can
              clear them in Profile.
            </p>
          )}
          <footer className="z-permission-footer">
            <Button disabled={busy} onClick={() => void start()}>
              {busy ? 'Connecting…' : 'Allow microphone'}
            </Button>
            <button className="z-auth-link" disabled={busy} onClick={switchToText}>
              Use text instead
            </button>
            {guest ? (
              <a className="z-auth-link" href="/">
                Back to kitchen
              </a>
            ) : (
              <form action={signOut}>
                <button className="z-auth-link" type="submit" disabled={busy}>
                  Sign out
                </button>
              </form>
            )}
          </footer>
        </>
      ) : (
        <>
          <header className="z-setup-top">
            <span>Getting to know you</span>
            <span>{stageLabel}</span>
          </header>
          <div className="z-setup-orb">
            <SiraOrb state={state} />
          </div>
          <section className="z-setup-conversation" aria-live="polite">
            <p className="z-setup-question">{lastPrompt || 'Hi ' + (name || 'there') + '. I’m Sira.'}</p>
            {lastReply && !allSet && <p className="z-reply">{lastReply}</p>}
          </section>
          <div className="z-setup-bottom">
            {!allSet && (
              <section className="z-setup-hints">
                <h2>{mode === 'voice' ? 'You can say' : 'Try a reply'}</h2>
                {(hints[dialog.step] ?? []).map((h) => (
                  <button
                    key={h}
                    className="z-suggestion"
                    disabled={busy}
                    onClick={() => {
                      setDraft('');
                      void answer(h);
                    }}
                  >
                    “{h}”
                  </button>
                ))}
              </section>
            )}
            {wakeArmed && <p className="z-setup-note">Say “Hey Sira” to continue.</p>}
            {error && (
              <p className="z-error" role="alert">
                {error}
              </p>
            )}
            <div className="z-setup-voice">
              <VoiceStatus state={state} />
              {mode === 'voice' && (
                <button
                  className="z-home-mic"
                  disabled={busy}
                  onClick={paused ? resume : stop}
                  aria-label={paused ? 'Resume microphone' : 'Pause microphone'}
                >
                  {paused ? 'Mic' : 'Off'}
                </button>
              )}
            </div>
            {!allSet &&
              (mode === 'voice' ? (
                <button className="z-auth-link z-setup-fallback" disabled={busy} onClick={switchToText}>
                  Use text instead
                </button>
              ) : (
                <>
                  <form className="sira-text-form" onSubmit={submit}>
                    <input
                      className="z-input"
                      aria-label="Reply to Sira"
                      placeholder="Reply to Sira"
                      maxLength={300}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      disabled={busy}
                    />
                    <Button type="submit" disabled={busy || !draft.trim()}>
                      Send
                    </Button>
                  </form>
                  <button
                    className="z-auth-link z-setup-fallback"
                    disabled={busy}
                    onClick={() => void start()}
                  >
                    Switch to voice
                  </button>
                </>
              ))}
            {busy && <p className="z-setup-note">Saving your confirmed preferences…</p>}
          </div>
        </>
      )}
    </main>
  );
}
