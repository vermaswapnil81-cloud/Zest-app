import { useEffect, useRef, useState } from 'react';
import { AudioLines } from 'lucide-react';

// Check the actual input device independently from the browser's recognition service.
export function MicCheck({ onBusy }: { onBusy: (busy: boolean) => void }) {
  const [message, setMessage] = useState('');
  const [testing, setTesting] = useState(false);
  const [volume, setVolume] = useState(0);
  const stop = useRef<() => void>(() => {});
  useEffect(() => {
    const hide = () => {
      if (document.hidden) stop.current();
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      stop.current();
    };
  }, []);
  async function check() {
    if (testing) {
      stop.current();
      return;
    }
    let live = true,
      stream: MediaStream | undefined,
      context: AudioContext | undefined,
      frame = 0,
      timeout = 0;
    function finish(note = '') {
      if (!live) return;
      live = false;
      window.clearTimeout(timeout);
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((t) => t.stop());
      void context?.close();
      setTesting(false);
      onBusy(false);
      setMessage(note);
    }
    stop.current = finish;
    setTesting(true);
    onBusy(true);
    setVolume(0);
    setMessage('Allow microphone access to test your input.');
    try {
      context = new AudioContext();
      const ready = context.resume();
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!live) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      await ready;
      if (!live) return;
      const analyser = context.createAnalyser();
      analyser.fftSize = 512;
      context.createMediaStreamSource(stream).connect(analyser);
      const samples = new Uint8Array(analyser.fftSize);
      let detected = false;
      setMessage('Say a few words. This 5-second check stays on your device.');
      function measure() {
        if (!live) return;
        analyser.getByteTimeDomainData(samples);
        const rms = Math.sqrt(samples.reduce((sum, n) => sum + (n - 128) ** 2, 0) / samples.length);
        if (rms > 1.8) detected = true;
        setVolume(Math.min(100, Math.round(rms * 6)));
        frame = requestAnimationFrame(measure);
      }
      measure();
      timeout = window.setTimeout(
        () =>
          finish(
            detected
              ? 'Sound detected. ' +
                  ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window
                    ? 'Enable voice and say “Check microphone” to test recognition.'
                    : 'Speech commands need a supported browser. Try Chrome or Safari.')
              : 'No sound detected. Check the selected microphone, then try again.',
          ),
        5000,
      );
    } catch {
      finish('Couldn’t access the microphone. Check site permissions and try again.');
    }
  }
  return (
    <div className="stack">
      <button className="pill" onClick={() => void check()}>
        <AudioLines />
        {testing ? 'Stop test' : 'Test microphone'}
      </button>
      {testing && (
        <meter style={{ width: '100%' }} aria-label="Microphone input level" max={100} value={volume} />
      )}
      {message && <p role="status">{message}</p>}
    </div>
  );
}
