import { voiceLabels, type VoiceState } from '@/lib/voice-state';
export function VoiceStatus({ state, preview = false }: { state: VoiceState; preview?: boolean }) { return <div className="z-voice-status" data-state={state} role="status" aria-live="polite">{preview ? 'Preview: ' : ''}{voiceLabels[state]}</div>; }
