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
 return <main className="z-auth z-auth--m3" data-stage={stage} aria-busy={busy}>
  {stage==='code'?<button type="button" className="z-auth-back" aria-label="Back to email" disabled={busy} onClick={()=>{setStage('form');setCode('');setError('');setUntil(0)}}><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5m7 7-7-7 7-7"/></svg></button>:<div className="z-auth-kicker">Zest</div>}
  <header className="z-auth-heading"><h1 className="z-heading">{stage==='code'?'Check your email':mode==='signup'?'Let’s get you set up.':'Welcome back.'}</h1><p className="z-helper">{stage==='code'?<>If the address is eligible, we’ll send a 6-digit code to <span className="z-auth-email">{email}</span>.</>:mode==='signup'?'Create an account to keep your recipes, lists and cooking progress in one place.':'Your kitchen is waiting. Sign in to continue cooking with Sira.'}</p></header>
  {!configured&&<p className="z-config-note" role="status">Development setup: configure Supabase before signing in.</p>}
  {stage==='form'?<div className="z-auth-content"><form className="z-auth-form" onSubmit={send}>
   {mode==='signup'&&<TextField id="name" label="What should Sira call you?" placeholder="Your first name" autoComplete="given-name" required maxLength={80} value={name} onChange={e=>setName(e.target.value)}/>}
   <TextField id="email" label="Email" type="email" placeholder="you@example.com" autoComplete="email" required maxLength={254} value={email} onChange={e=>{setEmail(e.target.value);setUntil(0)}} helper="We’ll email you a 6-digit code. No password needed."/>
   {error&&<p className="z-error" role="alert">{error}</p>}
   <Button type="submit" disabled={busy||!configured}>{busy?'Please wait…':mode==='signup'?'Create account':'Send sign-in code'}</Button>
  </form><div className="z-auth-divider"><span aria-hidden="true"/>or<span aria-hidden="true"/></div><Button variant="secondary" className="z-google-button" disabled={busy||!configured||!googleEnabled} onClick={google}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48"><path fill="#4285F4" d="M43.61 24.46c0-1.36-.12-2.68-.35-3.96H24v7.49h11a9.4 9.4 0 0 1-4.08 6.17v5.13h6.6c3.86-3.56 6.09-8.8 6.09-14.83Z"/><path fill="#34A853" d="M24 44c5.51 0 10.13-1.83 13.51-4.96l-6.6-5.13c-1.83 1.23-4.17 1.96-6.91 1.96-5.32 0-9.83-3.59-11.44-8.42H5.75v5.28A20 20 0 0 0 24 44Z"/><path fill="#FBBC05" d="M12.56 27.45a12.02 12.02 0 0 1 0-6.9v-5.28H5.75a20 20 0 0 0 0 17.46l6.81-5.28Z"/><path fill="#EA4335" d="M24 12.13c3.01 0 5.71 1.03 7.84 3.06l5.88-5.88A19.16 19.16 0 0 0 24 4 20 20 0 0 0 5.75 15.27l6.81 5.28C14.17 15.72 18.68 12.13 24 12.13Z"/></svg><span>Continue with Google</span></Button></div>:<form className="z-auth-form z-auth-content" onSubmit={verify}>
  <TextField id="code" className="z-otp" label="6-digit sign-in code" placeholder="000000" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required maxLength={6} value={code} aria-label="Six-digit verification code" onChange={e=>setCode(e.target.value.replace(/\D/g,'').slice(0,6))}/>
  {error&&<p className="z-error" role="alert">{error}</p>}<Button type="submit" disabled={busy||!configured||code.length!==6}>{busy?'Verifying…':'Verify'}</Button><button type="button" className="z-auth-link" disabled={busy} onClick={()=>{setStage('form');setCode('');setError('');setUntil(0)}}>Change email</button>
  </form>}
  <footer className="z-auth-footer">{stage==='code'?<p>Didn’t get it? <button className="z-auth-link" disabled={busy||seconds>0||!configured} onClick={()=>void send()}>{seconds>0?`Send again in ${seconds}s`:'Send again'}</button></p>:<><p>{mode==='signup'?'Already have an account?':'New to Zest?'} <button className="z-auth-link" disabled={busy} onClick={switchMode}>{mode==='signup'?'Sign in':'Create account'}</button></p><p>By continuing, you can review our <a href="/legal">Terms &amp; Privacy</a>.</p></>}</footer>
 </main>;
}
