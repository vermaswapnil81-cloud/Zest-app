'use server';
import { verifiedUser } from '@/lib/auth/server';
import { type Pantry, valid } from '@/lib/kitchen';
export async function syncKitchen(owner: string, data: Pantry) {
  if (!valid(data) || JSON.stringify(data).length > 64000) return false;
  const session = await verifiedUser();
  if (!session || session.user.id !== owner) return false;
  const { error } = await session.client.from('kitchens').upsert({ user_id: owner, data });
  return !error;
}
