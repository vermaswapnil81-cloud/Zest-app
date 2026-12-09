'use client';
import { useEffect,useState,type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { requestCode,verifyCode,googleSignIn } from '@/app/auth/actions';
export function AuthForm({configured,googleEnabled,oauthError}:{configured:boolean;googleEnabled:boolean;oauthError:boolean}){
 const [mode,setMode]=useState<'signup'|'signin'>('signup'),[stage,setStage]=useState<'form'|'code'>('form');
 const [name,setName]=useState(''),[email,setEmail]=useState(''),[code,setCode]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(oauthError?'Google sign-in did not finish. Please try again.':''),[until,setUntil]=useState(0),[now,setNow]=useState(0);
 const router=useRouter(); const seconds=Math.max(0,Math.ceil((until-now)/1000));
 useEffect(()=>{if(!until)return;const t=window.setInterval(()=>setNow(Date.now()),500);return()=>window.clearInterval(t)},[until]);
 async function send(e?:FormEvent){e?.preventDefault(); if(busy||!configured||seconds>0)return;setBusy(true);setError('');try{const r=await requestCode(email.trim(),mode,name);if(r.ok){const time=Date.now();setNow(time);setUntil(time+60000);setStage('code');setCode('');}else setError(r.message)}catch{setError('Unable to connect. Please try again.')}finally{setBusy(false)}}
 async function verify(e:FormEvent){e.preventDefault();if(busy||!configured)return;setBusy(true);setError('');try{const r=await verifyCode(email.trim(),code);if(r.ok){router.replace('/setup');router.refresh();}else setError(r.message)}catch{setError('Unable to connect. Please try again.')}finally{setBusy(false)}}
 async function google(){if(busy||!googleEnabled)return;setBusy(true);setError('');try{const r=await googleSignIn();if(!r.ok)setError(r.message);}catch{setError('Google sign-in could not start. Please try again.')}finally{setBusy(false)}}
 function switchMode(){setMode(m=>m==='signup'?'signin':'signup');setError('');setUntil(0)}
 return <main className="z-auth" data-stage={stage}>
  <header className="z-auth-heading"><h1 className="z-heading">{stage==='code'?'Check your email':mode==='signup'?'Let’s get you setup.':'Welcome back.'}</h1><p className="z-helper">{stage==='code'?<>If the address is eligible, we’ll send a 6-digit code to <span className="z-auth-email">{email}</span>.</>:mode==='signup'?'Your recipes, lists and progress are saved to your account':'Sign in to continue cooking with Sira.'}</p></header>
  {!configured&&<p className="z-config-note" role="status">Development setup: configure Supabase before signing in.</p>}
  {stage==='form'?<div className="z-auth-content"><form className="z-auth-form" onSubmit={send}>
   {mode==='signup'&&<TextField id="name" label="What should Sira call you?" placeholder="Your first name" autoComplete="given-name" required maxLength={80} value={name} onChange={e=>setName(e.target.value)}/>}
   <TextField id="email" label="Email" type="email" placeholder="You@example.com" autoComplete="email" required maxLength={254} value={email} onChange={e=>{setEmail(e.target.value);setUntil(0)}} helper="We’ll send a sign-in code. No password to remember."/>
   {error&&<p className="z-error" role="alert">{error}</p>}
   <Button type="submit" disabled={busy||!configured}>{busy?'Please wait…':'Continue'}</Button>
  </form><div className="z-auth-divider"><span/>or<span/></div><Button variant="secondary" disabled={busy||!configured||!googleEnabled} onClick={google}>Continue with Google</Button></div>:<form className="z-auth-form z-auth-content" onSubmit={verify}>
  <TextField id="code" className="z-otp" label="Sign-in code" placeholder="······" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required maxLength={6} value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,'').slice(0,6))}/>
  {error&&<p className="z-error" role="alert">{error}</p>}<Button type="submit" disabled={busy||!configured||code.length!==6}>{busy?'Verifying…':'Verify'}</Button><button type="button" className="z-auth-link" disabled={busy} onClick={()=>{setStage('form');setCode('');setError('');setUntil(0)}}>Change email</button>
  </form>}
  <footer className="z-auth-footer">{stage==='code'?<p>Didn’t get it? <button className="z-auth-link" disabled={busy||seconds>0||!configured} onClick={()=>void send()}>{seconds>0?`Send again in ${seconds}s`:'Send again'}</button></p>:<><p>{mode==='signup'?'Already have an account?':'New to Zest?'} <button className="z-auth-link" disabled={busy} onClick={switchMode}>{mode==='signup'?'Sign in':'Create account'}</button></p><p>Review the <a href="/legal">Terms and Privacy information.</a></p></>}</footer>
 </main>;
}
