import { redirect } from 'next/navigation';
import { getProfile } from '@/lib/auth/server';
import { authConfig } from '@/lib/auth/config';
import { Kitchen } from '@/components/kitchen/Kitchen';
export const dynamic = 'force-dynamic';
export default async function Page() {
  const session = await getProfile();
  if (session) redirect(session.profile?.onboarding_completed ? '/home' : '/setup');
  return <Kitchen canSignIn={!!authConfig()} />;
}
