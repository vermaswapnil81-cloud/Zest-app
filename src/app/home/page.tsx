import { redirect } from 'next/navigation';
import { getProfile } from '@/lib/auth/server';
import { signOut } from '@/app/auth/actions';
import { Button } from '@/components/ui/Button';
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<{error?:string}>}){const query=await searchParams;const result=await getProfile();if(!result)redirect('/auth');if(!result.profile?.onboarding_completed)redirect('/setup');return <main className="z-auth"><header className="z-auth-heading"><h1 className="z-heading">Welcome back.</h1><p className="z-helper">Your account is verified. The Sira home screen is planned for a later phase.</p></header>{query.error==='signout'&&<p className="z-error" role="alert">Sign-out failed. Try again.</p>}<form className="z-auth-footer" action={signOut}><Button variant="secondary" type="submit">Sign out</Button></form></main>}
