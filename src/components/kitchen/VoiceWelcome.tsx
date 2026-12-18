import { useEffect, useRef } from 'react';
import { Mic, ShieldCheck, AudioLines } from 'lucide-react';
import { BrandLogo } from '../auth/BrandLogo';

export function VoiceWelcome({
  enable,
  skip,
  busy,
  example,
}: {
  enable: () => void;
  skip: () => void;
  busy: boolean;
  example: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="voiceWelcome"
      aria-labelledby="voice-title"
      onCancel={(event) => {
        event.preventDefault();
        skip();
      }}
    >
      <div className="voiceIntro">
        <BrandLogo />
        <div className="voiceMark">
          <Mic size={42} strokeWidth={1.7} />
        </div>
        <h1 id="voice-title">Let Sira hear you</h1>
        <p>Find a recipe, move through steps and set timers while your hands are busy.</p>
        <div className="example">
          <AudioLines />
          <span>
            Try saying <strong>“{example}”</strong>
          </span>
        </div>
        <div className="privacy">
          <ShieldCheck />
          <small>
            Your browser may process audio for speech recognition. Say “mute” or hide this tab to stop
            listening.
          </small>
        </div>
        <div className="voiceDecide">
          <button className="primary" disabled={busy} onClick={enable}>
            <Mic />
            {busy ? 'Waiting for permission…' : 'Enable microphone'}
          </button>
          <button className="text" onClick={skip}>
            {busy ? 'Cancel' : 'Not now'}
          </button>
        </div>
      </div>
    </dialog>
  );
}
