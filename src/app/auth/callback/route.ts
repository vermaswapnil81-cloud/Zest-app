import { NextRequest, NextResponse } from 'next/server';
import { authClient } from '@/lib/auth/server';
import { authConfig } from '@/lib/auth/config';
export async function GET(request:NextRequest) {
  const cfg=authConfig();
  if (!cfg) return new NextResponse('Authentication is not configured.',{status:503});
  const code=request.nextUrl.searchParams.get('code');
  const client=await authClient();
  if (code && client) {
    const {error}=await client.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL('/setup',cfg.origin));
  }
  return NextResponse.redirect(new URL('/auth?error=oauth',cfg.origin));
}
