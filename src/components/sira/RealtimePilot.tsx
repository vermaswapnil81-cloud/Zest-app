'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Dish } from '@/lib/recipes/catalog';
import { Button } from '@/components/ui/Button';
import { VoiceStatus } from './VoiceStatus';
import { SiraOrb } from './SiraOrb';
import type { VoiceState } from '@/lib/voice-state';
import { startWakeListener } from '@/lib/sira/wake-word';
type Connection = {
  pc: RTCPeerConnection;
  dc: RTCDataChannel;
  stream: MediaStream | null;
  abort: AbortController;
  timer: ReturnType<typeof setTimeout> | null;
  idle: ReturnType<typeof setTimeout> | null;
  mic: boolean;
};
type Message = { role: 'You' | 'Sira'; text: string };
class SessionError extends Error {}
export function RealtimePilot({
  enabled,
  onClose,
  dish,
  servings = 2,
  step = -1,
}: {
  enabled: boolean;
  onClose: () => void;
  dish?: Dish;
  servings?: number;
  step?: number;
}) {
  const active = useRef<Connection | null>(null),
    generation = useRef(0),
    audio = useRef<HTMLAudioElement>(null),
    pending = useRef(false),
    wakeStop = useRef<(() => void) | null>(null),
    wakeAllowed = useRef(false),
    micMuted = useRef(false);
  const [state, setState] = useState<VoiceState>('idle'),
    [messages, setMessages] = useState<Message[]>([]),
    [draft, setDraft] = useState(''),
    [error, setError] = useState(''),
    [connected, setConnected] = useState(false),
    [starting, setStarting] = useState(false),
    [muted, setMuted] = useState(false),
    [standby, setStandby] = useState(false);
  function release() {
    generation.current++;
    pending.current = false;
    wakeStop.current?.();
    wakeStop.current = null;
    const c = active.current;
    active.current = null;
    if (c) {
      c.abort.abort();
      if (c.timer) clearTimeout(c.timer);
      if (c.idle) clearTimeout(c.idle);
      c.stream?.getTracks().forEach((t) => t.stop());
      c.dc.close();
      c.pc.close();
    }
    if (audio.current) {
      audio.current.pause();
      audio.current.srcObject = null;
    }
  }
  function stop() {
    wakeAllowed.current = false;
    release();
    setStandby(false);
    setConnected(false);
    setStarting(false);
    setMuted(false);
    setState('idle');
  }
  function sleep(c: Connection) {
    if (active.current !== c) return;
    const arm = wakeAllowed.current && c.mic && !micMuted.current && !document.hidden;
    release();
    setConnected(false);
    setStarting(false);
    setMuted(false);
    if (!arm) {
      setStandby(false);
      setState('idle');
      return;
    }
    setStandby(true);
    setState('standby');
    setError('');
    wakeStop.current = startWakeListener({
      onListening: () => setState('standby'),
      onWake: () => {
        wakeStop.current = null;
        setStandby(false);
        if (wakeAllowed.current && !document.hidden) void connect(true);
      },
      onError: (message) => {
        stop();
        setError(message);
      },
    });
  }
  function resetIdle(c: Connection) {
    if (c.idle) clearTimeout(c.idle);
    c.idle = setTimeout(() => sleep(c), 60000);
  }
  useEffect(() => () => release(), []);
  useEffect(() => {
    const hide = () => {
      if (document.hidden) stop();
    };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, []);
  function add(role: Message['role'], text: string) {
    if (text.trim()) setMessages((v) => [...v.slice(-29), { role, text: text.slice(0, 2000) }]);
  }
  function sendEvent(event: object) {
    const dc = active.current?.dc;
    if (dc?.readyState === 'open') dc.send(JSON.stringify(event));
  }
  async function connect(mic: boolean) {
    if (!enabled || pending.current || active.current) return;
    wakeStop.current?.();
    wakeStop.current = null;
    setStandby(false);
    wakeAllowed.current = mic;
    micMuted.current = !mic;
    pending.current = true;
    const attempt = ++generation.current;
    setStarting(true);
    setState('connecting');
    setError('');
    setMuted(!mic);
    let stream: MediaStream | null = null;
    try {
      if (mic) {
        if (!navigator.mediaDevices?.getUserMedia)
          throw Error('Microphone not supported. Choose text mode.');
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
      }
      if (generation.current !== attempt) {
        stream?.getTracks().forEach((t) => t.stop());
        return;
      }
      const pc = new RTCPeerConnection(),
        dc = pc.createDataChannel('oai-events'),
        abort = new AbortController();
      const c: Connection = { pc, dc, stream, abort, timer: null, idle: null, mic };
      active.current = c;
      if (stream) stream.getAudioTracks().forEach((t) => pc.addTrack(t, stream!));
      else pc.addTransceiver('audio', { direction: 'recvonly' });
      pc.ontrack = (e) => {
        if (active.current !== c || !audio.current) return;
        audio.current.srcObject = e.streams[0] ?? new MediaStream([e.track]);
        void audio.current.play().catch(() => setError('Tap the audio control to play Sira’s voice.'));
      };
      pc.onconnectionstatechange = () => {
        if (active.current !== c) return;
        if (['failed', 'disconnected', 'closed'].includes(pc.connectionState)) {
          sleep(c);
        }
      };
      dc.onopen = () => {
        if (active.current !== c) return;
        setStarting(false);
        setConnected(true);
        setState(mic ? 'listening' : 'ready');
        if (c.timer) clearTimeout(c.timer);
        c.timer = setTimeout(() => sleep(c), 300000);
        resetIdle(c);
      };
      dc.onclose = () => {
        if (active.current === c) sleep(c);
      };
      dc.onmessage = (e) => {
        if (active.current !== c) return;
        try {
          const v = JSON.parse(e.data);
          switch (v.type) {
            case 'input_audio_buffer.speech_started':
              if (c.idle) {
                clearTimeout(c.idle);
                c.idle = null;
              }
              setState('user_speaking');
              break;
            case 'input_audio_buffer.speech_stopped':
              resetIdle(c);
              setState('processing');
              break;
            case 'response.created':
              resetIdle(c);
              setState('processing');
              break;
            case 'output_audio_buffer.started':
              if (c.idle) {
                clearTimeout(c.idle);
                c.idle = null;
              }
              setState('assistant_speaking');
              break;
            case 'output_audio_buffer.stopped':
            case 'output_audio_buffer.cleared':
              resetIdle(c);
              setState(c.stream?.getAudioTracks().some((t) => t.enabled) ? 'listening' : 'ready');
              break;
            case 'conversation.item.input_audio_transcription.completed':
              if (typeof v.transcript === 'string') add('You', v.transcript);
              break;
            case 'response.output_audio_transcript.done':
            case 'response.output_text.done':
              if (typeof (v.transcript ?? v.text) === 'string') add('Sira', v.transcript ?? v.text);
              break;
            case 'response.done':
              resetIdle(c);
              if (v.response?.status === 'failed') setError('Sira could not answer. Try again.');
              break;
            case 'error':
              setError('Voice service reported an error. Try again.');
              break;
          }
        } catch {
          /* Ignore malformed events. */
        }
      };
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      const r = await fetch('/api/sira/session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/sdp',
          ...(dish
            ? {
                'X-Zest-Recipe': dish.id,
                'X-Zest-Servings': String(servings),
                'X-Zest-Step': String(step),
              }
            : {}),
        },
        body: offer.sdp,
        signal: abort.signal,
      });
      if (!r.ok) {
        const failure = await r.json().catch(() => null);
        throw new SessionError(failure?.error || 'Live voice is unavailable. Please try again.');
      }
      if (active.current !== c) return;
      await pc.setRemoteDescription({ type: 'answer', sdp: await r.text() });
      if (active.current === c && !c.timer)
        c.timer = setTimeout(() => {
          stop();
          setError('Connection timed out. Please try again.');
        }, 20000);
    } catch (e) {
      stream?.getTracks().forEach((t) => t.stop());
      if (generation.current !== attempt) return;
      stop();
      setState('error');
      setError(
        e instanceof SessionError
          ? e.message
          : e instanceof Error && e.name === 'NotAllowedError'
            ? 'Microphone permission denied. Try text mode.'
            : 'Unable to connect. Check microphone access or use text mode.',
      );
    } finally {
      if (generation.current === attempt) pending.current = false;
    }
  }
  function toggleMute() {
    const tracks = active.current?.stream?.getAudioTracks() ?? [];
    if (!tracks.length) return;
    tracks.forEach((t) => {
      t.enabled = muted;
    });
    micMuted.current = !muted;
    setMuted(!muted);
    setState(muted ? 'listening' : 'muted');
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    const value = draft.trim();
    if (!connected || !value || state === 'processing' || state === 'assistant_speaking') return;
    sendEvent({
      type: 'conversation.item.create',
      item: { type: 'message', role: 'user', content: [{ type: 'input_text', text: value }] },
    });
    sendEvent({ type: 'response.create' });
    add('You', value);
    setDraft('');
    if (active.current) resetIdle(active.current);
    setState('processing');
  }
  return (
    <section className="sira-pilot">
      <div className="sira-top">
        <button
          className="sira-text-btn"
          onClick={() => {
            stop();
            onClose();
          }}
        >
          Back to Zest
        </button>
        <span className="sira-chip">Live voice</span>
      </div>
      <h1>Talk to Sira.</h1>
      <p className="z-helper">
        Ask about{' '}
        {dish
          ? dish.title + (step >= 0 ? ' · Step ' + (step + 1) : '')
          : 'a cooking technique or ingredient'}
        . Audio, messages and the current recipe go to OpenAI. API usage charges apply. Use voice
        commands in the kitchen for timers and step controls. After a pause, “Hey Sira” can start a new
        call. Tap End to stop.
      </p>
      <SiraOrb state={state} />
      <VoiceStatus state={state} />
      <audio ref={audio} autoPlay controls className="sira-audio" aria-label="Sira voice playback" />
      {error && (
        <p className="z-error" role="alert">
          {error}
        </p>
      )}
      {!enabled ? (
        <p className="z-config-note">
          Live AI voice is not enabled yet. Guided setup is available without an API key.
        </p>
      ) : !connected ? (
        <>
          {standby && (
            <>
              <p className="sira-wake-hint">
                Say <strong>“Hey Sira”</strong> to start a new session.
              </p>
              <Button variant="secondary" onClick={stop}>
                Turn off microphone
              </Button>
            </>
          )}
          <Button disabled={starting} onClick={() => void connect(true)}>
            {starting ? 'Connecting…' : standby ? 'Connect now' : 'Start voice & wake-up'}
          </Button>
          <Button variant="secondary" disabled={starting} onClick={() => void connect(false)}>
            Connect without microphone
          </Button>
          {starting && (
            <button className="sira-text-btn" onClick={stop}>
              Cancel
            </button>
          )}
        </>
      ) : (
        <>
          <div className="sira-controls">
            <Button variant="secondary" disabled={!active.current?.stream} onClick={toggleMute}>
              {muted ? 'Unmute' : 'Mute'}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                sendEvent({ type: 'response.cancel' });
                sendEvent({ type: 'output_audio_buffer.clear' });
                setState('interrupted');
              }}
            >
              Interrupt
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                const c = active.current;
                if (c && wakeAllowed.current && !micMuted.current) sleep(c);
                else stop();
              }}
            >
              Sleep
            </Button>
            <Button variant="secondary" onClick={stop}>
              End
            </Button>
          </div>
          <div className="sira-transcript" aria-live="polite">
            {messages.map((m, i) => (
              <p
                key={i}
                className={m.role === 'You' ? 'sira-message sira-message--user' : 'sira-message'}
              >
                <strong>{m.role}</strong>
                {m.text}
              </p>
            ))}
          </div>
          <form className="sira-text-form" onSubmit={submit}>
            <input
              className="z-input"
              aria-label="Type a message"
              placeholder="Type a message"
              value={draft}
              maxLength={500}
              onChange={(e) => setDraft(e.target.value)}
            />
            <Button
              type="submit"
              disabled={!draft.trim() || state === 'processing' || state === 'assistant_speaking'}
            >
              Send
            </Button>
          </form>
        </>
      )}
    </section>
  );
}
