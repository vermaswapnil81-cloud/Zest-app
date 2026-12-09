import type { VoiceState } from '@/lib/voice-state';
/** CSS/SVG interim visual; original Figma artwork is still pending. */
export function SiraOrb({state='idle'}:{state?:VoiceState}){
 return <div className="sira-orb" data-state={state} aria-hidden="true"><div className="sira-orb-inner"><svg width="52" height="48" viewBox="0 0 52 48" fill="none"><path d="M5 24v-8m10 19V13m11 29V6m11 29V13m10 15v-8" stroke="currentColor" strokeWidth="5" strokeLinecap="round"/></svg></div></div>;
}
