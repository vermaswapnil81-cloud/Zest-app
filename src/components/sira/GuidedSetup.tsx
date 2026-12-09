'use client';
import { useEffect,useRef,useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { signOut } from '@/app/auth/actions';
import { completeSetup } from '@/app/setup/actions';
import { experienceOptions,dietOptions,allergyOptions,languageOptions,optionLabel,type Preferences } from '@/lib/onboarding';
import { SiraOrb } from './SiraOrb';
import { VoiceStatus } from './VoiceStatus';
import { RealtimePilot } from './RealtimePilot';
import type { VoiceState } from '@/lib/voice-state';
type Recognition={lang:string;continuous:boolean;interimResults:boolean;onresult:((e:{results:ArrayLike<ArrayLike<{transcript:string}>>})=>void)|null;onerror:(()=>void)|null;onend:(()=>void)|null;start:()=>void;abort:()=>void};
type RecognitionCtor=new()=>Recognition;
const initial:Preferences={experience:'',diet:'',exclusions:'',allergyStatus:'',allergies:'',language:'en-IN'};
const copy={
 'en-IN':['How comfortable are you in the kitchen?','What kind of food do you usually eat?','Any food allergies or ingredients you avoid?','Does everything look right?'],
 'hi-IN':['आप खाना बनाने में कितने सहज हैं?','आप आमतौर पर किस तरह का खाना खाते हैं?','क्या आपको किसी खाने से एलर्जी है या आप कुछ सामग्री से बचते हैं?','क्या ये जानकारी सही है?'],
 hinglish:['Kitchen mein aap kitne comfortable hain?','Aap usually kis tarah ka khana khate hain?','Koi food allergy ya ingredient jo aap avoid karte hain?','Kya sab details sahi hain?']
};
export function GuidedSetup({name,liveEnabled}:{name:string;liveEnabled:boolean}){
 const router=useRouter(),[step,setStep]=useState(0),[prefs,setPrefs]=useState<Preferences>(initial),[mic,setMic]=useState(false),[readAloud,setReadAloud]=useState(false),[state,setState]=useState<VoiceState>('idle'),[error,setError]=useState(''),[busy,setBusy]=useState(false),[pilot,setPilot]=useState(false),[heard,setHeard]=useState(''),[voiceField,setVoiceField]=useState<'allergies'|'exclusions'>('allergies');
 const recognition=useRef<Recognition|null>(null),mounted=useRef(true),request=useRef(0),saving=useRef(false);
 const lang=prefs.language as keyof typeof copy,question=step>0?copy[lang]?.[step-1]??copy['en-IN'][step-1]:'';
 const set=<K extends keyof Preferences>(key:K,value:Preferences[K])=>setPrefs(p=>({...p,[key]:value}));
 function silence(){request.current++;recognition.current?.abort();recognition.current=null;if(typeof window!=='undefined'&&'speechSynthesis' in window)window.speechSynthesis.cancel();setState('idle');}
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;request.current++;recognition.current?.abort();if('speechSynthesis' in window)window.speechSynthesis.cancel();};},[]);
 useEffect(()=>{const hide=()=>{if(document.hidden)silence();};document.addEventListener('visibilitychange',hide);return()=>document.removeEventListener('visibilitychange',hide);},[]);
 function speak(text:string){if(!('speechSynthesis' in window)||!text)return;silence();const utterance=new SpeechSynthesisUtterance(text);utterance.lang=lang==='en-IN'?'en-IN':'hi-IN';utterance.rate=.94;const id=request.current;utterance.onstart=()=>{if(mounted.current&&id===request.current)setState('assistant_speaking');};utterance.onend=utterance.onerror=()=>{if(mounted.current&&id===request.current)setState('idle');};window.speechSynthesis.speak(utterance);}
 function go(next:number){silence();setError('');setHeard('');setStep(next);if(next>0&&readAloud)speak(copy[lang][next-1]);}
 async function allow(){
  if(busy)return;setBusy(true);setError('');const id=++request.current;
  try{
   if(!navigator.mediaDevices?.getUserMedia)throw Error('unsupported');
   const stream=await navigator.mediaDevices.getUserMedia({audio:true});
   stream.getTracks().forEach(t=>t.stop());
   if(!mounted.current||id!==request.current)return;
   setMic(true);setReadAloud(true);setStep(1);speak(copy[lang][0]);
  }catch{if(mounted.current&&id===request.current)setError('Microphone unavailable or permission denied. You can continue with touch or text.');}
  finally{if(mounted.current)setBusy(false);}
 }
 function listen(){
  if(!mic)return;silence();setError('');setHeard('');
  const w=window as unknown as {SpeechRecognition?:RecognitionCtor;webkitSpeechRecognition?:RecognitionCtor};
  const C=w.SpeechRecognition??w.webkitSpeechRecognition;
  if(!C){setError('Speech recognition is not supported in this browser. Use the options or type instead.');return;}
  const r=new C();recognition.current=r;const id=request.current;
  r.lang=lang==='en-IN'?'en-IN':'hi-IN';r.continuous=false;r.interimResults=false;
  r.onresult=e=>{if(!mounted.current||id!==request.current)return;const transcript=e.results[0]?.[0]?.transcript??'';setHeard(transcript.slice(0,300));};
  r.onerror=()=>{if(mounted.current&&id===request.current){setError('Could not recognise speech. Try again or type your answer.');setState('idle');}};
  r.onend=()=>{if(mounted.current&&id===request.current){recognition.current=null;setState('idle');}};
  try{r.start();setState('listening');}catch{recognition.current=null;setState('idle');setError('Could not start microphone. Try again.');}
 }
 function applyHeard(){
  const t=heard.trim().toLowerCase();
  if(step===1){
   const match=experienceOptions.find(([id,label])=>t===id||t===label.toLowerCase());
   const guessed=match?.[0]??(/beginner|starting|शुरुआत/.test(t)?'beginner':/sometimes|occasionally|कभी/.test(t)?'occasional':/experienced|confident|अच्छा/.test(t)?'experienced':null);
   if(guessed)set('experience',guessed);else{setError('Please choose the experience that matches what you said.');return;}
  }else if(step===2){
   const match=dietOptions.find(([id,label])=>t===id||t===label.toLowerCase());
   const guessed=match?.[0]??(/non.?veg|non vegetarian|मांस/.test(t)?'non_vegetarian':/eggetarian|अंड/.test(t)?'eggetarian':/vegan/.test(t)?'vegan':/vegetarian|शाकाहारी/.test(t)?'vegetarian':null);
   if(guessed)set('diet',guessed);else{setError('Please choose the diet that matches what you said.');return;}
  }else if(step===3){
   if(voiceField==='allergies'){setPrefs(p=>({...p,allergyStatus:'specified',allergies:heard.trim().slice(0,300)}));}else set('exclusions',heard.trim().slice(0,300));
  }
  setHeard('');setError('');
 }
 async function finish(){
  if(saving.current)return;saving.current=true;silence();setBusy(true);setError('');
  try{const result=await completeSetup(prefs);if(!result.ok){setError(result.message);return;}router.replace('/home');router.refresh();}
  catch{setError('Unable to save. Please try again.');}
  finally{saving.current=false;if(mounted.current)setBusy(false);}
 }
 const choices=(options:readonly (readonly [string,string])[],field:'experience'|'diet'|'allergyStatus')=><div className="sira-options" role="group" aria-label={field}>{options.map(([id,label])=><button key={id} type="button" className="sira-option" aria-pressed={prefs[field]===id} onClick={()=>{silence();setHeard('');setError('');if(field==='allergyStatus')setPrefs(p=>({...p,allergyStatus:id,allergies:id==='specified'?p.allergies:''}));else set(field,id);}}>{label}{prefs[field]===id&&<span aria-hidden="true">✓</span>}</button>)}</div>;
 if(pilot)return <main className="z-auth z-auth--m3 sira-screen"><RealtimePilot enabled={liveEnabled} onClose={()=>setPilot(false)}/></main>;
 return <main className="z-auth z-auth--m3 sira-screen">
  <div className="sira-top">{step>0?<button className="sira-text-btn" disabled={busy} onClick={()=>go(step-1)}>← Back</button>:<span className="sira-wordmark">Zest</span>}<span className="sira-chip">{step===0?'Welcome':step+' of 4'}</span></div>
  {step>0&&<div className="sira-progress" role="progressbar" aria-label="Setup progress" aria-valuemin={0} aria-valuemax={4} aria-valuenow={step}>{[1,2,3,4].map(i=><span key={i} data-active={i<=step}/>)}</div>}
  <SiraOrb state={state}/><VoiceStatus state={state}/>
  {step===0?<><header className="sira-heading"><h1>Hey{name?', '+name:''}!</h1><h2>Meet Sira.</h2><p>Your cooking companion. Let’s get to know how you cook.</p></header><div className="sira-note">Use your voice or continue with touch. Zest only activates the microphone after you choose it. Browser speech services may process your audio.</div><label className="sira-language">Voice prompt language<select value={prefs.language} onChange={e=>set('language',e.target.value)}>{languageOptions.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>{error&&<p className="z-error" role="alert">{error}</p>}<Button disabled={busy} onClick={()=>void allow()}>{busy?'Checking microphone…':'Enable microphone'}</Button><Button variant="secondary" disabled={busy} onClick={()=>go(1)}>Continue with touch</Button><button className="sira-text-btn" disabled={busy} onClick={()=>{silence();setPilot(true);}}>Try live AI voice {liveEnabled?'':'· setup required'}</button><form action={signOut}><button className="sira-text-btn" disabled={busy} type="submit">Sign out</button></form></>:<>
   <header className="sira-heading"><h1>{question}</h1><p>{step===4?'Review and confirm before we save your preferences.':step===3?'Choose carefully. “Not sure” is different from no allergies.':'Select an answer or use the microphone.'}</p></header>
   <div className="sira-controls"><button className="sira-text-btn" disabled={busy} onClick={()=>speak(question)}>Read aloud</button><button className="sira-text-btn" disabled={busy} onClick={()=>{silence();setReadAloud(false);}}>Stop audio</button></div>
   {step===1&&choices(experienceOptions,'experience')}
   {step===2&&choices(dietOptions,'diet')}
   {step===3&&<>{choices(allergyOptions,'allergyStatus')}{prefs.allergyStatus==='specified'&&<label className="sira-language">List your allergies<input className="z-input" maxLength={300} value={prefs.allergies} onChange={e=>set('allergies',e.target.value)} placeholder="e.g. peanuts, milk"/></label>}<label className="sira-language">Ingredients you avoid (optional)<input className="z-input" maxLength={300} value={prefs.exclusions} onChange={e=>set('exclusions',e.target.value)} placeholder="e.g. mushrooms"/></label></>}
   {step<4&&mic&&<div className="sira-note">{step===3&&<label className="sira-language">Dictate into<select value={voiceField} onChange={e=>setVoiceField(e.target.value as 'allergies'|'exclusions')}><option value="allergies">Allergies</option><option value="exclusions">Ingredients to avoid</option></select></label>}<Button variant="secondary" onClick={state==='listening'?silence:listen}>{state==='listening'?'Stop listening':'Tap to speak'}</Button>{heard&&<><p>You said: {heard}</p><Button onClick={applyHeard}>Use this answer</Button></>}<p className="z-meta">Check recognised words before continuing.</p></div>}
   {step===4&&<dl className="sira-review"><dt>Cooking experience</dt><dd>{optionLabel(experienceOptions,prefs.experience)}</dd><dt>Diet</dt><dd>{optionLabel(dietOptions,prefs.diet)}</dd><dt>Allergies</dt><dd>{prefs.allergyStatus==='specified'?prefs.allergies:optionLabel(allergyOptions,prefs.allergyStatus)}</dd><dt>Ingredients to avoid</dt><dd>{prefs.exclusions||'Not specified'}</dd><dt>Voice language</dt><dd>{optionLabel(languageOptions,prefs.language)}</dd></dl>}
   {error&&<p className="z-error" role="alert">{error}</p>}
   {step===4?<><Button disabled={busy} onClick={()=>void finish()}>{busy?'Saving…':'Confirm and finish'}</Button><Button variant="secondary" disabled={busy} onClick={()=>go(1)}>Edit answers</Button></>:<Button disabled={step===1?!prefs.experience:step===2?!prefs.diet:!prefs.allergyStatus||(prefs.allergyStatus==='specified'&&!prefs.allergies.trim())} onClick={()=>go(step+1)}>Continue</Button>}
   <p className="sira-footnote">Guided setup · Preferences are saved only after you confirm.</p>
  </>}
 </main>;
}
