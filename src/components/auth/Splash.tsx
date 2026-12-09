'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { BrandLogo } from './BrandLogo';
export function Splash({destination}:{destination:'/auth'|'/setup'|'/home'}){
  const router=useRouter();
  useEffect(()=>{const t=window.setTimeout(()=>router.replace(destination),1350);return()=>window.clearTimeout(t)},[destination,router]);
  return <main className="z-splash"><BrandLogo/><a className="z-splash-skip" href={destination}>Continue</a></main>;
}
