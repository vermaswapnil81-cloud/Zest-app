'use client';
import { useState } from 'react';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { Suggestion, UserReply } from '@/components/sira/Conversation';
import { VoiceOrb } from '@/components/sira/VoiceOrb';
import { VoiceStatus } from '@/components/sira/VoiceStatus';
import type { VoiceState } from '@/lib/voice-state';
const palette = [['Canvas','#FDECD8'],['Accent','#FF8A36'],['Ink','#3A1B0B'],['Supporting','#6B4A36'],['Control','#2F2F2F'],['Placeholder','#747474'],['Suggestion','#FEF1E2'],['Reply','#FFF8F0'],['Input','#FFFFFF']];
const options = ['I’m a beginner','I cook sometimes','I cook a lot'];
export default function FoundationPage() {
  const [reply, setReply] = useState('I’m a beginner');
  const [state, setState] = useState<VoiceState>('idle');
  const [notice, setNotice] = useState('');
  const [name, setName] = useState('');
  return <Screen>
    <header className="z-preview-header z-stack"><p className="z-meta">ZEST / PHASE 01</p><h1 className="z-heading">Design foundation</h1><p className="z-helper">Cooking, in conversation.</p><p className="z-preview-note">Component test page, not the final app. No account data or microphone audio is collected.</p></header>
    <section className="z-preview-section" aria-labelledby="colors"><h2 className="z-section" id="colors">Color palette</h2><div className="z-palette">{palette.map(([label,color])=><div className="z-swatch" key={label}><span style={{backgroundColor:color}}/><strong>{label}</strong><span>{color}</span></div>)}</div></section>
    <section className="z-preview-section" aria-labelledby="type"><h2 className="z-section" id="type">Typography</h2><div className="z-preview-panel"><p className="z-heading">Let Sira hear you</p><p className="z-greeting">Good evening,</p><p className="z-conversation">What are we cooking today?</p><p className="z-section">You can say</p><p className="z-helper">Your recipes, lists and progress are saved.</p><p className="z-meta">12 px recipe metadata</p></div><p className="z-preview-note">Nebulica and SF Pro are declared; the installed system fallback is used if licensed fonts are unavailable.</p></section>
    <section className="z-preview-section" aria-labelledby="controls"><h2 className="z-section" id="controls">Controls</h2><TextField id="preview-name" label="What should Sira call you?" placeholder="Your first name" value={name} onChange={e=>setName(e.target.value)} autoComplete="off"/><Button onClick={()=>setNotice('Primary control works — no account created.')}>Continue</Button><Button variant="secondary" onClick={()=>setNotice('Secondary control works — Google login is not connected.')}>Continue with Google</Button><p className="z-preview-note" role="status">{notice}</p></section>
    <section className="z-preview-section" aria-labelledby="voice"><h2 className="z-section" id="voice">Sira conversation components</h2><VoiceOrb/><p className="z-conversation" style={{textAlign:'center'}}>Have you cooked much before?</p><UserReply text={reply}/><p className="z-section">You can say</p>{options.map(option=><Suggestion key={option} onClick={()=>setReply(option)}>“{option}”</Suggestion>)}<VoiceStatus state={state} preview/><div className="z-preview-actions"><button onClick={()=>setState('listening')}>Listening</button><button onClick={()=>setState('assistant_speaking')}>Speaking</button><button onClick={()=>setState('idle')}>Off</button></div><p className="z-preview-note">Display-only voice states. The real AI engine, original orb and icon exports are pending.</p></section>
  </Screen>;
}
