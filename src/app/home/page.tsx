import { redirect } from 'next/navigation';
import { Kitchen } from '@/components/kitchen/Kitchen';
import { getProfile } from '@/lib/auth/server';
import { voicePilotEnabled } from '@/lib/sira/config';
export const dynamic='force-dynamic';
export default async function Page(){
 const result=await getProfile();if(!result)redirect('/auth');if(!result.profile?.onboarding_completed)redirect('/setup');
 const {data}=await result.client.from('user_preferences').select('cooking_experience,diet,allergy_status,allergies,exclusions,language,confirmed').eq('user_id',result.user.id).maybeSingle();
 const preferences=data?.confirmed?{experience:data.cooking_experience,diet:data.diet,allergyStatus:data.allergy_status,allergies:data.allergies,exclusions:data.exclusions,language:data.language}:null;
 const name=(result.profile.display_name??'').trim().split(/\s+/)[0]||'';
 const {data:kitchen,error}=await result.client.from("kitchens").select("data").eq("user_id",result.user.id).maybeSingle();
 return <Kitchen initial={kitchen?.data} sync={!error} userId={result.user.id} name={name} preferences={preferences} liveEnabled={voicePilotEnabled(result.user.id)} canSignIn/>;
}
