'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { BrandLogo } from './BrandLogo';
export function Splash({destination}:{destination:'/auth'|'/setup'|'/home'}){
  const router=useRouter();
  useEffect(()=>{
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t=window.setTimeout(()=>router.replace(destination),reduced?0:1500);
    return()=>window.clearTimeout(t);
  },[destination,router]);
  return <main className="z-splash" aria-label="Zest is opening"><BrandLogo/><span className="z-visually-hidden" role="status">Opening Zest</span><noscript><a href={destination}>Open Zest</a></noscript></main>;
}
