import { GuidedSetup } from '@/components/sira/GuidedSetup';
import { getProfile } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const session = await getProfile();
  return <GuidedSetup guest={!session} name={session?.profile?.display_name?.split(' ')[0] || ''} />;
}
