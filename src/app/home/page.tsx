import { redirect } from 'next/navigation';
import { getProfile } from '@/lib/auth/server';
import { voicePilotEnabled } from '@/lib/sira/config';
import { HomePilot } from '@/components/sira/HomePilot';
export const dynamic='force-dynamic';
export default async function Page(){
 const result=await getProfile();if(!result)redirect('/auth');if(!result.profile?.onboarding_completed)redirect('/setup');
 return <HomePilot name={(result.profile.display_name??'').trim().split(/\s+/)[0]||''} liveEnabled={voicePilotEnabled(result.user.id)}/>;
}
