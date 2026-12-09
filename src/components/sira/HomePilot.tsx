'use client';
import {useState} from 'react';
import {RealtimePilot} from './RealtimePilot';
import {SiraOrb} from './SiraOrb';
import {Button} from '@/components/ui/Button';
import {signOut} from '@/app/auth/actions';
export function HomePilot({name,liveEnabled}:{name:string;liveEnabled:boolean}){
 const [pilot,setPilot]=useState(false);
 return <main className="z-auth z-auth--m3 sira-screen">{pilot?<RealtimePilot enabled={liveEnabled} onClose={()=>setPilot(false)}/>:<><div className="sira-top"><span className="sira-wordmark">Zest</span><form action={signOut}><button className="sira-text-btn" type="submit">Sign out</button></form></div><div className="sira-heading"><h1>Welcome{name?', '+name:''}.</h1><p>Your preferences are saved.</p></div><SiraOrb/><div className="sira-heading"><h2>What are we cooking today?</h2><p>Talk to Sira in the voice pilot. Recipe discovery and guided cooking will arrive in subsequent phases.</p></div><Button onClick={()=>setPilot(true)}>Talk to Sira</Button><div className="sira-note">Development home · Recipe and cooking features are not connected yet.</div></>}</main>;
}
