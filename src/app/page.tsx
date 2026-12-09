import { Splash } from '@/components/auth/Splash';
import { getProfile } from '@/lib/auth/server';
export const dynamic='force-dynamic';
export default async function Page(){const session=await getProfile();return <Splash destination={!session?'/auth':session.profile?.onboarding_completed?'/home':'/setup'}/>;}
