'use server';
import { redirect } from 'next/navigation';
import { authClient } from '@/lib/auth/server';
import { authConfig } from '@/lib/auth/config';
export type AuthResult = {ok:true} | {ok:false;message:string};
const failure = (message:string):AuthResult => ({ok:false,message});
const emailValid = (value:unknown):value is string => typeof value==='string' && value.length<=254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
export async function requestCode(email: string, mode: 'signup'|'signin', name: string):Promise<AuthResult> {
  if (!emailValid(email) || !['signup','signin'].includes(mode) || typeof name!=='string' || name.length>80 || (mode==='signup'&&!name.trim())) return failure('Check the information you entered.');
  const client=await authClient();
  if (!client) return failure('Authentication has not been configured.');
  try {
    const {error}=await client.auth.signInWithOtp({email:email.trim(),options:{emailRedirectTo:authConfig()!.origin+'/auth/callback',shouldCreateUser:mode==='signup',...(mode==='signup'?{data:{display_name:name.trim()}}:{})}});
    // Generic response avoids revealing whether an address is registered. Provider enforces send limits.
    if (error?.status === 429) return failure('Too many requests. Wait a minute before trying again.');
    if (error && (!error.status || error.status>=500)) return failure('Email delivery is unavailable. Please try again later.');
    return {ok:true};
  } catch {return failure('Unable to connect. Please try again.');}
}
export async function verifyCode(email:string, token:string):Promise<AuthResult> {
  if (!emailValid(email)||typeof token!=='string'||!/^\d{6,8}$/.test(token)) return failure('Enter the code from your email.');
  const client=await authClient();
  if (!client) return failure('Authentication has not been configured.');
  try {
    const {data,error}=await client.auth.verifyOtp({email:email.trim(),token,type:'email'});
    if (error||!data.user||!data.session) return failure('That code is invalid or expired. Try again or request a new code.');
    return {ok:true};
  } catch {return failure('Unable to connect. Please try again.');}
}
export async function googleSignIn():Promise<AuthResult> {
  const cfg=authConfig(); const client=await authClient();
  if (!cfg||!client||process.env.GOOGLE_AUTH_ENABLED!=='true') return failure('Google sign-in is not configured.');
  const {data,error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:`${cfg.origin}/auth/callback`,skipBrowserRedirect:true}});
  if (error||!data.url) return failure('Google sign-in could not start. Please try again.');
  redirect(data.url);
}
export async function signOut() {
  const client=await authClient();
  if (client) {const {error}=await client.auth.signOut({scope:'local'}); if(error) redirect('/setup?error=signout');}
  redirect('/auth');
}
