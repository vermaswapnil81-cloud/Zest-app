import { redirect } from 'next/navigation';
import { getProfile } from '@/lib/auth/server';
import { signOut } from '@/app/auth/actions';
import { Button } from '@/components/ui/Button';
import { GuidedSetup } from '@/components/sira/GuidedSetup';
import { voicePilotEnabled } from '@/lib/sira/config';
export const dynamic='force-dynamic';
export default async function Page(){
 const result=await getProfile();if(!result)redirect('/auth');
 if(result.profile?.onboarding_completed)redirect('/home');
 if(result.profileError)return <main className="z-auth z-auth--m3"><header className="z-auth-heading"><h1 className="z-heading">Account verified.</h1><p className="z-helper">Your profile could not be loaded. Try refreshing or sign in again.</p></header><form action={signOut}><Button variant="secondary" type="submit">Sign out</Button></form></main>;
 return <GuidedSetup name={(result.profile?.display_name??'').trim().split(/\s+/)[0]||''} liveEnabled={voicePilotEnabled(result.user.id)}/>;
}
