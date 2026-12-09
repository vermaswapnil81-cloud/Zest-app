import { redirect } from 'next/navigation';
import { AuthForm } from '@/components/auth/AuthForm';
import { authConfig } from '@/lib/auth/config';
import { verifiedUser } from '@/lib/auth/server';
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<{error?:string}>}){
 if(await verifiedUser())redirect('/setup');
 const query=await searchParams;
 return <AuthForm configured={!!authConfig()} googleEnabled={process.env.GOOGLE_AUTH_ENABLED==='true'} oauthError={query.error==='oauth'}/>;
}
