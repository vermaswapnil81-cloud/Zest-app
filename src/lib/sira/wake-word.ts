// Foreground, explicitly enabled browser recognition. Not an offline wake-word model.
export function isWakeWord(text: string): boolean {
  const s = text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[.,!?;:।]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return /^(hey|hi|hello|okay|ok|हे|हेय|हाय|हेलो|ओके) (sira|seera|sierra|syra|sarah|siri|सीरा|सिरा|साइरा|सारा)$/.test(
    s,
  );
}
type Recognizer = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  abort: () => void;
};
type Ctor = new () => Recognizer;
export function startWakeListener({
  onWake,
  onListening,
  onError,
  language = 'en-IN',
}: {
  onWake: (command?: string) => void;
  onListening: () => void;
  onError: (message: string) => void;
  language?: string;
}): () => void {
  let stopped = false,
    r: Recognizer | null = null,
    timer: ReturnType<typeof setTimeout> | null = null,
    watchdog: ReturnType<typeof setTimeout> | null = null,
    failures = 0;
  const w = window as unknown as { SpeechRecognition?: Ctor; webkitSpeechRecognition?: Ctor };
  const C = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  function clearTimers() {
    if (timer) clearTimeout(timer);
    if (watchdog) clearTimeout(watchdog);
    timer = null;
    watchdog = null;
  }
  function stop() {
    if (stopped) return;
    stopped = true;
    clearTimers();
    document.removeEventListener('visibilitychange', visibility);
    const old = r;
    r = null;
    if (old) {
      old.onstart = null;
      old.onresult = null;
      old.onerror = null;
      old.onend = null;
      try {
        old.abort();
      } catch {}
    }
  }
  function fail(message: string) {
    stop();
    onError(message);
  }
  function visibility() {
    if (document.hidden) stop();
  }
  function run() {
    if (stopped || document.hidden) {
      stop();
      return;
    }
    if (!C) {
      fail('Voice wake-up is not supported in this browser.');
      return;
    }
    const current = new C();
    r = current;
    let heard = false,
      command = '',
      error = '',
      began = Date.now();
    current.lang = language;
    current.continuous = false;
    current.interimResults = false;
    current.onstart = () => {
      if (!stopped && r === current) {
        began = Date.now();
        onListening();
      }
    };
    current.onresult = (e) => {
      if (!stopped && r === current) {
        const speech = (e.results[0]?.[0]?.transcript ?? '')
          .replace(/[,!?।.]/g, ' ')
          .trim()
          .split(/\s+/);
        heard = isWakeWord(speech.slice(0, 2).join(' '));
        command = speech.slice(2).join(' ');
        if (/^(mute|stop listening|microphone off|सुनना बंद करो)$/i.test(speech.join(' '))) {
          heard = true;
          command = 'mute';
        }
      }
    };
    current.onerror = (e) => {
      if (!stopped && r === current) error = e.error ?? 'unknown';
    };
    current.onend = () => {
      if (stopped || r !== current) return;
      r = null;
      clearTimers();
      if (heard && !error) {
        stop();
        onWake(command);
        return;
      }
      if (error && error !== 'no-speech' && error !== 'aborted') {
        fail('Wake-word listening stopped: microphone or speech service unavailable.');
        return;
      }
      failures = Date.now() - began < 700 ? failures + 1 : 0;
      if (failures >= 3) {
        fail('Your browser stopped wake-word listening. Enable it again to continue.');
        return;
      }
      timer = setTimeout(run, 350 + failures * 500);
    };
    try {
      current.start();
      watchdog = setTimeout(() => {
        if (!stopped && r === current)
          fail('Wake-word recognition timed out. Enable it again to continue.');
      }, 90000);
    } catch {
      fail('Unable to start wake-word listening. Enable it again to continue.');
    }
  }
  document.addEventListener('visibilitychange', visibility);
  // Defer the initial start so the caller can retain the cleanup function even on failure.
  timer = setTimeout(run, 250);
  return stop;
}
