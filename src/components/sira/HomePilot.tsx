'use client';
import {useEffect,useState,type FormEvent} from 'react';
import type {HomeAssetMap} from '@/lib/home-assets';
import {RealtimePilot} from './RealtimePilot';
import {VoiceStatus} from './VoiceStatus';
import {SiraOrb} from './SiraOrb';
import {Button} from '@/components/ui/Button';
import {Suggestion} from './Conversation';
import {signOut} from '@/app/auth/actions';
import {homeIntent,greeting,type HomeTab} from '@/lib/sira/home-intent';
import {useHomeVoice} from './useHomeVoice';
import type {Recipe} from '@/lib/recipes/starter';
import {dietOptions,experienceOptions,optionLabel} from '@/lib/onboarding';
type Preferences={diet:string;experience:string;allergyStatus:string;allergies:string;exclusions:string;language:string};
const tabs:readonly [HomeTab,string][]=[['sira','Sira'],['explore','Explore'],['meal-plan','Meal Plan'],['kitchen','My Kitchen']];
const labels=Object.fromEntries(tabs) as Record<HomeTab,string>;
export function HomePilot({name,liveEnabled,preferences,recipes,assets}:{name:string;liveEnabled:boolean;preferences:Preferences|null;recipes:Recipe[];assets:HomeAssetMap}){
 const [tab,setTab]=useState<HomeTab>('sira'),[pilot,setPilot]=useState(false),[profile,setProfile]=useState(false),[selected,setSelected]=useState<Recipe|null>(null),[draft,setDraft]=useState(''),[textOpen,setTextOpen]=useState(false),[hour,setHour]=useState<number|null>(null),[recipeIndex,setRecipeIndex]=useState(0);
 const language=preferences?.language??'en-IN';
 const recommended=recipes[Math.min(recipeIndex,Math.max(0,recipes.length-1))];
 const front=tab==='sira'&&!profile;
 const micAction=()=>{if(voice.enabled)voice.off();else if(window.confirm('Enable Sira microphone and foreground wake-word listening? Your browser speech service may process nearby audio. Turn off the microphone at any time.'))void voice.start();};
 function choose(query:'paneer'|'quick'){
  const item=query==='paneer'?recipes.find(r=>r.id==='matar-paneer'):recipes.find(r=>r.id==='tomato-chickpea')??recipes.find(r=>r.minutes<=20);
  setTab('explore');setProfile(false);setSelected(item??null);
  return item?'Here is '+item.title+'. It takes about '+item.minutes+' minutes. Check the ingredient list before cooking.':'I don’t have a matching starter recipe for your saved preferences yet. Explore will grow in the next phase.';
 }
 const voice=useHomeVoice((text)=>{
  const intent=homeIntent(text);
  switch(intent.kind){
   case 'navigate':setTab(intent.tab);setProfile(false);setSelected(null);return {reply:intent.tab==='meal-plan'||intent.tab==='kitchen'?'Opening '+labels[intent.tab]+'. This section is not connected yet.':'Opening '+labels[intent.tab]+'.'};
   case 'recipe':return {reply:choose(intent.query)};
   case 'profile':setProfile(true);return {reply:'Here are your saved cooking preferences.'};
   case 'sleep':return {reply:'Say Hey Sira when you need me.',mode:'standby'};
   case 'mute':return {reply:'Microphone turned off.',mode:'mute'};
   case 'repeat':return {reply:'Try saying something with paneer, a quick dinner for two, or open Explore.'};
   default:return {reply:'I can help you open a section or find a starter recipe. Try saying open Explore, or something with paneer.'};
  }
 },language);
 useEffect(()=>{const update=()=>setHour(new Date().getHours());update();const t=setInterval(update,60000);return()=>clearInterval(t);},[]);
 function selectTab(next:HomeTab){setTab(next);setProfile(false);setSelected(null);}
 function submit(e:FormEvent){e.preventDefault();if(!draft.trim())return;voice.command(draft);setDraft('');}
 if(pilot)return <main className="z-auth z-auth--m3 sira-screen"><RealtimePilot enabled={liveEnabled} onClose={()=>setPilot(false)}/></main>;
 return <main className="z-home z-home-exact" data-view={front?'home':'section'} data-node-id="115:1316">
  <div className="z-home-content">
   <header className="z-home-header">
    <div><h1 className="z-greeting">{hour===null?'Hello,':greeting(hour)}</h1><p>{name||'Home cook'}</p></div>
    <button className="z-home-profile" aria-label="Open your profile and voice settings" aria-expanded={profile} onClick={()=>setProfile(v=>!v)}>{assets.profile?<img src={assets.profile} width="44" height="44" alt=""/>:name.trim().charAt(0).toUpperCase()||'Z'}</button>
   </header>
   {profile?<section className="z-home-panel"><div className="z-home-section-head"><h2>Your profile</h2><button className="z-home-text" onClick={()=>setProfile(false)}>Close</button></div><dl className="sira-review"><dt>Cooking experience</dt><dd>{optionLabel(experienceOptions,preferences?.experience??'')}</dd><dt>Diet</dt><dd>{optionLabel(dietOptions,preferences?.diet??'')}</dd><dt>Allergies</dt><dd>{preferences?.allergyStatus==='none'?'No known allergies':preferences?.allergyStatus==='specified'?preferences.allergies:'Not confirmed'}</dd><dt>Ingredients to avoid</dt><dd>{preferences?.exclusions||'None specified'}</dd></dl><div className="z-home-panel"><h2>Voice settings</h2><p className="z-home-meta">Sira listens only while Zest is open and voice is enabled. Browser speech services may process audio. Turn the microphone off to stop wake-word listening.</p><Button variant="secondary" onClick={micAction}>{voice.enabled?'Turn off microphone':'Enable microphone'}</Button><Button variant="secondary" onClick={()=>setTextOpen(v=>!v)}>{textOpen?'Hide text input':'Type to Sira'}</Button>{liveEnabled&&<Button variant="secondary" onClick={()=>{voice.off();setPilot(true);}}>Live AI pilot</Button>}</div><form action={signOut} onSubmit={()=>voice.off()}><Button type="submit" variant="secondary">Sign out</Button></form></section>:tab==='sira'?<>
    <section className="z-home-hero" data-node-id="115:1319"><h2>What are we cooking<br/>today?</h2>
     <button className="z-home-orb" data-state={voice.state} onClick={()=>voice.enabled?voice.listen():micAction()} aria-label={voice.enabled?'Talk to Sira':'Enable Sira voice and wake-word listening'}>
      {assets.orb?<img src={assets.orb} alt="" width="140" height="140"/>:<SiraOrb state={voice.state}/>}
     </button>
    </section>
    <section className="z-home-panel z-home-recommendation" data-node-id="115:1339" aria-labelledby="dinner-heading"><h2 id="dinner-heading">Dinner inspiration</h2>
     {recommended?<><article className="z-home-recipe" data-node-id="115:1341"><div className="z-home-recipe-copy"><h3>{recommended.title}</h3><p>{recommended.minutes} min · {recommended.servings} servings</p><button className="z-home-cta" onClick={()=>{setSelected(recommended);setTab('explore');}}>Try this recipe</button></div>{assets.food&&recommended.id==='matar-paneer'&&<div className="z-home-food-crop"><img src={assets.food} alt="Matar Paneer" /></div>}</article><div className="z-home-pagination" aria-label="Dinner recommendations">{recipes.map((r,i)=><button key={r.id} aria-label={'Show '+r.title} aria-pressed={i===recipeIndex} onClick={()=>setRecipeIndex(i)}><span/></button>)}</div></>:<div className="z-home-empty">No starter recipe matches your saved preferences yet.</div>}
    </section>
    <section className="z-home-panel z-home-suggestions" data-node-id="115:1324"><h2>Try saying</h2><Suggestion onClick={()=>voice.command('Something with paneer')}>“Something with paneer”</Suggestion><Suggestion onClick={()=>voice.command('A quick dinner for two')}>“A quick dinner for two”</Suggestion></section>
   </>:tab==='explore'?<section className="z-home-panel"><div className="z-home-section-head"><h2>Explore</h2>{selected&&<button className="z-home-text" onClick={()=>setSelected(null)}>All recipes</button>}</div>{selected?<article className="z-home-detail"><h3>{selected.title}</h3><p>{selected.summary}</p><p>{selected.minutes} min · {selected.servings} servings · {selected.diet}</p><h4>Ingredients</h4><ul>{selected.ingredients.map(i=><li key={i}>{i}</li>)}</ul><p className="z-home-meta">{selected.allergens.length?'Contains: '+selected.allergens.join(', ')+'. ':''}Always check packaged ingredients and cross-contact risks.</p><h4>Instructions</h4><ol>{selected.steps.map(s=><li key={s}>{s}</li>)}</ol></article>:recipes.length?recipes.map(r=><button key={r.id} className="z-home-result" onClick={()=>setSelected(r)}><strong>{r.title}</strong><span>{r.minutes} min · {r.servings} servings</span></button>):<div className="z-home-empty">No starter recipes match the current preference screening. Full recipe discovery is the next phase.</div>}</section>:<section className="z-home-panel"><h2>{labels[tab]}</h2><div className="z-home-empty">{tab==='meal-plan'?'Your meal planning workspace will be connected in Phase 09.':'Your kitchen and shopping workspace will be connected in Phase 10.'}</div><Button variant="secondary" onClick={()=>selectTab('sira')}>Back to Sira</Button></section>}
   <section className="z-home-voice" aria-label="Sira interaction controls">
    {(!front||textOpen)&&(voice.heard||voice.reply)&&<div className="z-home-dialog" aria-live="polite">{voice.heard&&<p><strong>You</strong> {voice.heard}</p>}{voice.reply&&<p><strong>Sira</strong> {voice.reply}</p>}</div>}
    {front&&<span className="z-visually-hidden" role="status">{voice.reply}</span>}
    {voice.error&&<p className="z-error" role="alert">{voice.error}</p>}
    <div className="z-home-voice-row" data-node-id="115:1331"><button className="z-home-status-button" aria-label="Voice status; open text input" aria-expanded={textOpen} onClick={()=>setTextOpen(v=>!v)}><VoiceStatus state={voice.state}/></button><button className="z-home-mic" onClick={micAction} aria-label={voice.enabled?'Turn off microphone':'Enable microphone'} aria-pressed={voice.enabled} data-node-id="115:1334">{assets.mic?<img src={assets.mic} alt=""/>:<span>{voice.enabled?'Off':'Mic'}</span>}</button></div>
    {textOpen&&<form className="sira-text-form" onSubmit={submit}><input className="z-input" value={draft} maxLength={300} onChange={e=>setDraft(e.target.value)} aria-label="Type a request for Sira" placeholder="Ask Sira"/><Button type="submit" disabled={!draft.trim()}>Send</Button></form>}
   </section>
  </div>
  <nav className="z-home-nav" aria-label="Main navigation">{tabs.map(([id,label])=><button key={id} aria-current={tab===id?'page':undefined} onClick={()=>selectTab(id)}><span className="z-home-nav-indicator">{assets[id]?<img src={assets[id]} alt="" width="24" height="24"/>:<span className="z-home-nav-mark" aria-hidden="true"/>}</span><span>{label}</span></button>)}</nav>
 </main>;
}
