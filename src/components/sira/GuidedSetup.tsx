'use client';
import { useEffect,useRef,useState,type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { signOut } from '@/app/auth/actions';
import { completeSetup } from '@/app/setup/actions';
import { initialDialog,advance,prompt,stepProgress,type Dialog } from '@/lib/sira/setup-dialog';
import { SiraOrb } from './SiraOrb';
import { VoiceStatus } from './VoiceStatus';
import type { VoiceState } from '@/lib/voice-state';
import { startWakeListener } from '@/lib/sira/wake-word';
type Recognition={lang:string;continuous:boolean;interimResults:boolean;onresult:((e:{results:ArrayLike<ArrayLike<{transcript:string}>>})=>void)|null;onerror:((e:{error?:string})=>void)|null;onend:(()=>void)|null;start:()=>void;abort:()=>void};
type RecognitionCtor=new()=>Recognition;
type Mode='intro'|'voice'|'text';
type Message={role:'Sira'|'You';text:string};
export function GuidedSetup({name}:{name:string}){
 const router=useRouter();
 const [mode,setMode]=useState<Mode>('intro'),[dialog,setDialog]=useState<Dialog>(initialDialog),[state,setState]=useState<VoiceState>('idle'),[messages,setMessages]=useState<Message[]>([]),[error,setError]=useState(''),[draft,setDraft]=useState(''),[busy,setBusy]=useState(false),[paused,setPaused]=useState(false),[wakeArmed,setWakeArmed]=useState(false);
 const current=useRef<Dialog>(initialDialog()),activeMode=useRef<Mode>('intro'),recognition=useRef<Recognition|null>(null),epoch=useRef(0),alive=useRef(true),saving=useRef(false),enabled=useRef(false),timer=useRef<ReturnType<typeof setTimeout>|null>(null),log=useRef<HTMLDivElement>(null),turn=useRef(false),wakeStop=useRef<(()=>void)|null>(null);
 function add(role:Message['role'],text:string){if(alive.current)setMessages(m=>[...m.slice(-19),{role,text}]);}
 function clear(){
  epoch.current++;turn.current=false;wakeStop.current?.();wakeStop.current=null;setWakeArmed(false);
  if(timer.current){clearTimeout(timer.current);timer.current=null;}
  const r=recognition.current;recognition.current=null;if(r){r.onend=null;r.onerror=null;r.onresult=null;try{r.abort();}catch{}}
  if(typeof window!=='undefined'&&'speechSynthesis' in window)window.speechSynthesis.cancel();
 }
 function stop(){enabled.current=false;clear();setPaused(true);setState('muted');}
 useEffect(()=>{alive.current=true;const hide=()=>{if(document.hidden&&activeMode.current==='voice')stop();};document.addEventListener('visibilitychange',hide);return()=>{alive.current=false;enabled.current=false;clear();document.removeEventListener('visibilitychange',hide);};},[]);
 useEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight;},[messages]);
 function speechCtor(){const w=window as unknown as {SpeechRecognition?:RecognitionCtor;webkitSpeechRecognition?:RecognitionCtor};return w.SpeechRecognition??w.webkitSpeechRecognition;}
 function standby(){
  if(!alive.current||!enabled.current||activeMode.current!=='voice'||document.hidden||saving.current)return;
  clear();setPaused(false);setState('standby');setError('');
  wakeStop.current=startWakeListener({
   language:current.current.preferences.language==='hi-IN'?'hi-IN':'en-IN',
   onListening:()=>{if(alive.current&&enabled.current){setWakeArmed(true);setState('standby');}},
   onWake:()=>{if(!alive.current||!enabled.current||document.hidden)return;wakeStop.current=null;setWakeArmed(false);ask(current.current);},
   onError:message=>{if(alive.current){stop();setError(message);}}
  });
 }
 function listen(){
  if(!alive.current||!enabled.current||activeMode.current!=='voice'||saving.current||document.hidden)return;
  const C=speechCtor();
  if(!C){stop();setError('Voice recognition is unavailable in this browser. Use the text conversation instead.');return;}
  const r=new C(),id=epoch.current;recognition.current=r;
  r.lang=current.current.preferences.language==='en-IN'?'en-IN':'hi-IN';r.continuous=false;r.interimResults=false;
  let heard='',failure='';
  r.onresult=e=>{if(id===epoch.current&&recognition.current===r)heard=e.results[0]?.[0]?.transcript?.trim()??'';};
  r.onerror=e=>{failure=e.error??'unknown';};
  r.onend=()=>{
   if(id!==epoch.current||recognition.current!==r)return;recognition.current=null;
   if(timer.current){clearTimeout(timer.current);timer.current=null;}
   if(heard&&!failure){void answer(heard);return;}
   if(!failure||failure==='no-speech'){standby();return;}stop();setError('Microphone or speech service unavailable. Resume or use text.');
  };
  try{r.start();setState('listening');timer.current=setTimeout(()=>{if(recognition.current===r){standby();}},15000);}
  catch{stop();setError('Voice recognition could not start. Try again or use text.');}
 }
 function say(text:string,after:()=>void){
  clear();const id=epoch.current;
  if(activeMode.current!=='voice'||!enabled.current||!alive.current||document.hidden){setState('idle');return;}
  if(!('speechSynthesis' in window)){stop();setError('Spoken playback is not available here. Use the text conversation.');return;}
  const u=new SpeechSynthesisUtterance(text);u.lang=current.current.preferences.language==='en-IN'?'en-IN':'hi-IN';u.rate=.96;
  let done=false;
  const finish=(ok:boolean)=>{
   if(done||id!==epoch.current||!alive.current)return;done=true;
   if(timer.current){clearTimeout(timer.current);timer.current=null;}
   if(!ok){stop();setError('Voice playback stopped. Resume or use text.');return;}
   setState('ready');timer.current=setTimeout(()=>{timer.current=null;if(id===epoch.current&&enabled.current)after();},250);
  };
  u.onend=()=>finish(true);u.onerror=()=>finish(false);
  setState('assistant_speaking');timer.current=setTimeout(()=>finish(false),60000);
  try{window.speechSynthesis.speak(u);}catch{finish(false);}
 }
 function ask(d:Dialog,reply?:string){
  const text=reply??prompt(d);add('Sira',text);
  if(activeMode.current==='voice')say(text,listen);else setState('idle');
 }
 async function answer(raw:string){
  const text=raw.trim().slice(0,300);
  if(!text||turn.current||saving.current||!alive.current)return;
  clear();turn.current=true;setError('');add('You',text);setState('processing');
  if(activeMode.current==='voice'&&/^(go to sleep|sleep|wait|take a break|सो जाओ|रुको)[.! ]*$/i.test(text)){turn.current=false;add('Sira','Say Hey Sira when you’re ready.');say('Say Hey Sira when you’re ready.',standby);return;}
  if(activeMode.current==='voice'&&/^(stop listening|mute microphone|microphone off)[.! ]*$/i.test(text)){stop();return;}
  const outcome=advance(current.current,text);current.current=outcome.dialog;setDialog(outcome.dialog);
  if(!outcome.save){turn.current=false;ask(outcome.dialog,outcome.reply);return;}
  saving.current=true;setBusy(true);
  try{
   const result=await completeSetup(outcome.dialog.preferences);
   if(!alive.current)return;
   if(!result.ok){setError(result.message);add('Sira','I couldn’t save that yet. Say confirm again to retry.');turn.current=false;saving.current=false;if(enabled.current)say('I couldn’t save that yet. Say confirm again to retry.',listen);else setState('idle');return;}
   add('Sira','All set! Your preferences are saved. Let’s head to your kitchen.');
   const finish=()=>{if(!alive.current)return;enabled.current=false;clear();router.replace('/home');router.refresh();};
   if(activeMode.current==='voice'&&enabled.current){say('All set! Your preferences are saved. Let’s head to your kitchen.',finish);setTimeout(finish,6500);}else finish();
  }catch{if(alive.current){setError('Unable to save. Try confirming again.');setState('idle');}}
  finally{saving.current=false;turn.current=false;if(alive.current)setBusy(false);}
 }
 async function start(){
  if(busy||saving.current)return;setBusy(true);setError('');
  if(!speechCtor()||!('speechSynthesis' in window)||!navigator.mediaDevices?.getUserMedia){setError('This browser does not support the required voice features. You can use the text conversation.');setBusy(false);return;}
  clear();const id=epoch.current;
  try{
   const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
   stream.getTracks().forEach(t=>t.stop());
   if(!alive.current||id!==epoch.current||document.hidden)return;
   activeMode.current='voice';enabled.current=true;setMode('voice');setPaused(false);
   if(mode==='intro')setMessages([]);
   ask(current.current);
  }catch{if(alive.current&&id===epoch.current)setError('Microphone permission was denied or unavailable. Allow microphone access or use text.');}
  finally{if(alive.current)setBusy(false);}
 }
 function switchToText(){
  enabled.current=false;clear();activeMode.current='text';setMode('text');setState('idle');setPaused(false);setError('');
  if(mode==='intro')setMessages([]);
  ask(current.current);
 }
 function resume(){if(activeMode.current!=='voice'||saving.current)return;enabled.current=true;setPaused(false);setError('');say(prompt(current.current),listen);}
 function submit(e:FormEvent){e.preventDefault();if(busy||!draft.trim())return;const value=draft;setDraft('');void answer(value);}
 return <main className="z-auth z-auth--m3 sira-screen sira-voice-setup">
  <div className="sira-top"><span className="sira-wordmark">Zest</span><span className="sira-chip">{mode==='intro'?'Welcome':'Getting to know you'}</span></div>
  {mode!=='intro'&&<div className="sira-progress" role="progressbar" aria-label="Setup progress" aria-valuemin={0} aria-valuemax={6} aria-valuenow={stepProgress[dialog.step]}>{[1,2,3,4,5,6].map(i=><span key={i} data-active={i<=stepProgress[dialog.step]}/>)}</div>}
  <div className="sira-voice-hero"><SiraOrb state={state}/><VoiceStatus state={state}/></div>
  {mode==='intro'?<>
   <header className="sira-heading"><h1>Hey{name?', '+name:''}!</h1><h2>Meet Sira.</h2><p>Just talk to me. I’ll get your kitchen ready, one conversation at a time.</p></header>
   <p className="sira-footnote">Allow microphone access to talk and wake Sira with “Hey Sira” while this screen is open. Standby uses your browser’s speech service, which may process nearby audio. Pause microphone to stop all listening. Zest does not store audio recordings.</p>
   {wakeArmed&&<p className="sira-wake-hint">Say <strong>“Hey Sira”</strong> to continue.</p>}
   {error&&<p className="z-error" role="alert">{error}</p>}
   <div className="sira-voice-bottom"><Button disabled={busy} onClick={()=>void start()}>{busy?'Connecting microphone…':'Allow microphone & voice wake-up'}</Button><button className="sira-text-btn" disabled={busy} onClick={switchToText}>Use text instead</button><form action={signOut}><button className="sira-text-btn" type="submit" disabled={busy}>Sign out</button></form></div>
  </>:<>
   <div className="sira-dialogue" ref={log} role="log" aria-label="Conversation transcript" aria-live="polite">{messages.map((m,i)=><div className={'sira-dialog-turn'+(m.role==='You'?' sira-dialog-turn--user':'')} key={i}><span>{m.role}</span><p>{m.text}</p></div>)}</div>
   {error&&<p className="z-error" role="alert">{error}</p>}
   <div className="sira-voice-bottom">
   {mode==='voice'?<><Button variant="secondary" disabled={busy} onClick={paused?resume:stop}>{paused?'Resume conversation':'Pause microphone'}</Button><button className="sira-text-btn" disabled={busy} onClick={switchToText}>Use text instead</button></>:<><form className="sira-text-form" onSubmit={submit}><input className="z-input" aria-label="Reply to Sira" placeholder="Reply to Sira" maxLength={300} value={draft} onChange={e=>setDraft(e.target.value)} disabled={busy}/><Button type="submit" disabled={busy||!draft.trim()}>Send</Button></form><button className="sira-text-btn" disabled={busy} onClick={()=>void start()}>Switch to voice</button></>}
   <p className="sira-footnote">{busy?'Saving your confirmed preferences…':'Say “go to sleep” to pause the conversation, or “repeat” to hear the question. Nothing is saved until you confirm.'}</p></div>
  </>}
 </main>;
}
