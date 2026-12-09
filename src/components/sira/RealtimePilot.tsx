'use client';
import { useEffect,useRef,useState,type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { VoiceStatus } from './VoiceStatus';
import { SiraOrb } from './SiraOrb';
import type { VoiceState } from '@/lib/voice-state';
type Connection={pc:RTCPeerConnection;dc:RTCDataChannel;stream:MediaStream|null;abort:AbortController;timer:ReturnType<typeof setTimeout>|null};
type Message={role:'You'|'Sira';text:string};
export function RealtimePilot({enabled,onClose}:{enabled:boolean;onClose:()=>void}){
 const active=useRef<Connection|null>(null),generation=useRef(0),audio=useRef<HTMLAudioElement>(null),pending=useRef(false);
 const [state,setState]=useState<VoiceState>('idle'),[messages,setMessages]=useState<Message[]>([]),[draft,setDraft]=useState(''),[error,setError]=useState(''),[connected,setConnected]=useState(false),[starting,setStarting]=useState(false),[muted,setMuted]=useState(false);
 function release(){
  generation.current++;pending.current=false;
  const c=active.current;active.current=null;
  if(c){c.abort.abort();if(c.timer)clearTimeout(c.timer);c.stream?.getTracks().forEach(t=>t.stop());c.dc.close();c.pc.close();}
  if(audio.current){audio.current.pause();audio.current.srcObject=null;}
 }
 function stop(){release();setConnected(false);setStarting(false);setMuted(false);setState('idle');}
 useEffect(()=>()=>release(),[]);
 useEffect(()=>{const hide=()=>{if(document.hidden)stop();};document.addEventListener('visibilitychange',hide);return()=>document.removeEventListener('visibilitychange',hide);},[]);
 function add(role:Message['role'],text:string){if(text.trim())setMessages(v=>[...v.slice(-29),{role,text:text.slice(0,2000)}]);}
 function sendEvent(event:object){const dc=active.current?.dc;if(dc?.readyState==='open')dc.send(JSON.stringify(event));}
 async function connect(mic:boolean){
  if(!enabled||pending.current||active.current)return;
  pending.current=true;const attempt=++generation.current;setStarting(true);setState('connecting');setError('');setMessages([]);setMuted(!mic);
  let stream:MediaStream|null=null;
  try{
   if(mic){if(!navigator.mediaDevices?.getUserMedia)throw Error('Microphone not supported. Choose text mode.');stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});}
   if(generation.current!==attempt){stream?.getTracks().forEach(t=>t.stop());return;}
   const pc=new RTCPeerConnection(),dc=pc.createDataChannel('oai-events'),abort=new AbortController();
   const c:Connection={pc,dc,stream,abort,timer:null};active.current=c;
   if(stream)stream.getAudioTracks().forEach(t=>pc.addTrack(t,stream!));else pc.addTransceiver('audio',{direction:'recvonly'});
   pc.ontrack=e=>{if(active.current!==c||!audio.current)return;audio.current.srcObject=e.streams[0]??new MediaStream([e.track]);void audio.current.play().catch(()=>setError('Tap the audio control to play Sira’s voice.'));};
   pc.onconnectionstatechange=()=>{if(active.current!==c)return;if(['failed','disconnected','closed'].includes(pc.connectionState)){stop();setError('Connection ended. Reconnect when ready.');}};
   dc.onopen=()=>{if(active.current!==c)return;setStarting(false);setConnected(true);setState(mic?'listening':'ready');c.timer=setTimeout(()=>{stop();setError('The five-minute voice pilot ended. Start a new session if needed.');},300000);};
   dc.onclose=()=>{if(active.current===c){stop();setError('Voice session closed.');}};
   dc.onmessage=e=>{
    if(active.current!==c)return;
    try{const v=JSON.parse(e.data);
     switch(v.type){
      case 'input_audio_buffer.speech_started':setState('user_speaking');break;
      case 'input_audio_buffer.speech_stopped':setState('processing');break;
      case 'response.created':setState('processing');break;
      case 'output_audio_buffer.started':setState('assistant_speaking');break;
      case 'output_audio_buffer.stopped':case 'output_audio_buffer.cleared':setState(c.stream?.getAudioTracks().some(t=>t.enabled)?'listening':'ready');break;
      case 'conversation.item.input_audio_transcription.completed':if(typeof v.transcript==='string')add('You',v.transcript);break;
      case 'response.output_audio_transcript.done':case 'response.output_text.done':if(typeof (v.transcript??v.text)==='string')add('Sira',v.transcript??v.text);break;
      case 'response.done':if(v.response?.status==='failed')setError('Sira could not answer. Try again.');break;
      case 'error':setError('Voice service reported an error. Try again.');break;
     }
    }catch{/* Ignore malformed events. */}
   };
   const offer=await pc.createOffer();await pc.setLocalDescription(offer);
   const r=await fetch('/api/sira/session',{method:'POST',headers:{'Content-Type':'application/sdp'},body:offer.sdp,signal:abort.signal});
   if(!r.ok)throw Error('Live AI voice is unavailable. Use guided setup or retry.');
   if(active.current!==c)return;
   await pc.setRemoteDescription({type:'answer',sdp:await r.text()});
   if(active.current===c&&!c.timer)c.timer=setTimeout(()=>{stop();setError('Connection timed out or the pilot ended.');},300000);
  }catch(e){
   stream?.getTracks().forEach(t=>t.stop());
   if(generation.current!==attempt)return;
   stop();setState('error');setError(e instanceof Error&&e.name==='NotAllowedError'?'Microphone permission denied. Try text mode.':'Unable to connect. Check microphone access or use text mode.');
  }finally{if(generation.current===attempt)pending.current=false;}
 }
 function toggleMute(){const tracks=active.current?.stream?.getAudioTracks()??[];if(!tracks.length)return;tracks.forEach(t=>{t.enabled=muted;});setMuted(!muted);setState(muted?'listening':'muted');}
 function submit(e:FormEvent){e.preventDefault();const value=draft.trim();if(!connected||!value||state==='processing'||state==='assistant_speaking')return;sendEvent({type:'conversation.item.create',item:{type:'message',role:'user',content:[{type:'input_text',text:value}]}});sendEvent({type:'response.create'});add('You',value);setDraft('');setState('processing');}
 return <section className="sira-pilot"><div className="sira-top"><button className="sira-text-btn" onClick={()=>{stop();onClose();}}>Back to setup</button><span className="sira-chip">AI voice pilot</span></div><h1>Talk to Sira.</h1><p className="z-helper">Try a natural conversation. This pilot does not save your cooking preferences. Audio and messages are sent to the AI provider only while connected.</p><SiraOrb state={state}/><VoiceStatus state={state}/><audio ref={audio} autoPlay controls className="sira-audio" aria-label="Sira voice playback"/>{error&&<p className="z-error" role="alert">{error}</p>}{!enabled?<p className="z-config-note">Live AI voice is not enabled yet. Guided setup is available without an API key.</p>:!connected?<><Button disabled={starting} onClick={()=>void connect(true)}>{starting?'Connecting…':'Start voice conversation'}</Button><Button variant="secondary" disabled={starting} onClick={()=>void connect(false)}>Connect without microphone</Button>{starting&&<button className="sira-text-btn" onClick={stop}>Cancel</button>}</>:<><div className="sira-controls"><Button variant="secondary" disabled={!active.current?.stream} onClick={toggleMute}>{muted?'Unmute':'Mute'}</Button><Button variant="secondary" onClick={()=>{sendEvent({type:'response.cancel'});sendEvent({type:'output_audio_buffer.clear'});setState('interrupted');}}>Interrupt</Button><Button variant="secondary" onClick={stop}>End</Button></div><div className="sira-transcript" aria-live="polite">{messages.map((m,i)=><p key={i} className={m.role==='You'?'sira-message sira-message--user':'sira-message'}><strong>{m.role}</strong>{m.text}</p>)}</div><form className="sira-text-form" onSubmit={submit}><input className="z-input" aria-label="Type a message" placeholder="Type a message" value={draft} maxLength={500} onChange={e=>setDraft(e.target.value)}/><Button type="submit" disabled={!draft.trim()||state==='processing'||state==='assistant_speaking'}>Send</Button></form></>}</section>;
}
