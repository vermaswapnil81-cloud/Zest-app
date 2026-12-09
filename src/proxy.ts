import { createServerClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';
import { authConfig } from '@/lib/auth/config';
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({request});
  const cfg = authConfig();
  if (!cfg) return response;
  const client = createServerClient(cfg.url,cfg.key,{
    cookieOptions:{httpOnly:true,secure:cfg.secure,sameSite:'lax',path:'/'},
    cookies:{getAll:()=>request.cookies.getAll(),setAll:(entries)=>{
      entries.forEach(({name,value})=>request.cookies.set(name,value));
      response=NextResponse.next({request});
      entries.forEach(({name,value,options})=>response.cookies.set(name,value,{...options,httpOnly:true,secure:cfg.secure,sameSite:'lax',path:'/'}));
    }}
  });
  await client.auth.getUser();
  response.headers.set('Cache-Control','private, no-store');
  return response;
}
export const config={matcher:['/((?!_next/static|_next/image|favicon.ico|assets/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff2)$).*)']};
