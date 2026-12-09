import { redirect } from 'next/navigation';
import { statSync } from 'node:fs';
import { join } from 'node:path';
import {homeAssetFiles,type HomeAssetMap,type HomeAssetKey} from '@/lib/home-assets';
import { getProfile } from '@/lib/auth/server';
import { voicePilotEnabled } from '@/lib/sira/config';
import { HomePilot } from '@/components/sira/HomePilot';
import { eligibleRecipes } from '@/lib/recipes/starter';
export const dynamic='force-dynamic';
export default async function Page(){
 const result=await getProfile();if(!result)redirect('/auth');if(!result.profile?.onboarding_completed)redirect('/setup');
 const {data}=await result.client.from('user_preferences').select('cooking_experience,diet,allergy_status,allergies,exclusions,language,confirmed').eq('user_id',result.user.id).maybeSingle();
 const preferences=data?.confirmed?{experience:data.cooking_experience,diet:data.diet,allergyStatus:data.allergy_status,allergies:data.allergies,exclusions:data.exclusions,language:data.language}:null;
 const name=(result.profile.display_name??'').trim().split(/\s+/)[0]||'';
 const assets:HomeAssetMap={};
 for(const [key,file] of Object.entries(homeAssetFiles)){
  try{if(statSync(join(process.cwd(),'public','assets','home',file)).size>0)assets[key as HomeAssetKey]='/assets/home/'+file;}catch{/* Original asset not exported yet. */}
 }
 return <HomePilot name={name} preferences={preferences} recipes={eligibleRecipes(preferences)} liveEnabled={voicePilotEnabled(result.user.id)} assets={assets}/>;
}
