import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import { verifiedUser } from '@/lib/auth/server';
import { authConfig } from '@/lib/auth/config';
import { voicePilotEnabled } from '@/lib/sira/config';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const fail=(message:string,status:number)=>NextResponse.json({error:message},{status,headers:{'Cache-Control':'no-store'}});
export async function POST(req:NextRequest){
 const cfg=authConfig();
 if(!cfg||req.headers.get('origin')!==cfg.origin)return fail('Request not allowed.',403);
 const session=await verifiedUser();
 if(!session)return fail('Sign in to connect Sira.',401);
 if(!voicePilotEnabled(session.user.id))return fail('Live AI voice is not enabled for this account.',503);
 if(!req.headers.get('content-type')?.startsWith('application/sdp'))return fail('Invalid connection request.',415);
 const length=Number(req.headers.get('content-length')??0);
 if(length>65536)return fail('Connection request too large.',413);
 const sdp=await req.text();
 if(sdp.length>65536||!sdp.startsWith('v=0'))return fail('Invalid connection request.',400);
 const fd=new FormData();
 fd.set('sdp',sdp);
 fd.set('session',JSON.stringify({
  type:'realtime',model:process.env.SIRA_REALTIME_MODEL||'gpt-realtime-mini',
  instructions:'You are Sira, Zest’s warm, concise cooking companion. Speak naturally in English, Hindi, or Hinglish as requested. This is a voice pilot: you cannot save preferences, complete setup, start timers or change app data. Never claim to have done so. Ask one question at a time; do not request account details or sensitive information. For food safety and allergies, do not assume ingredients are safe. Keep responses short.',
  audio:{input:{transcription:{model:'gpt-4o-mini-transcribe'},turn_detection:{type:'server_vad',create_response:true,interrupt_response:true}},output:{voice:'marin'}}
 }));
 try{
  const res=await fetch('https://api.openai.com/v1/realtime/calls',{method:'POST',headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY,'OpenAI-Safety-Identifier':createHash('sha256').update('zest:'+session.user.id).digest('hex')},body:fd,signal:AbortSignal.timeout(20000)});
  if(!res.ok)return fail('Sira could not connect. Try again or use guided setup.',502);
  return new NextResponse(await res.text(),{status:200,headers:{'Content-Type':'application/sdp','Cache-Control':'no-store'}});
 }catch{return fail('Voice service unavailable. Try again.',502);}
}
