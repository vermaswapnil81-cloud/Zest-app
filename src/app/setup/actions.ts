'use server';
import { verifiedUser } from '@/lib/auth/server';
import { validatePreferences } from '@/lib/onboarding';
export async function completeSetup(input:unknown):Promise<{ok:true}|{ok:false;message:string}>{
 const values=validatePreferences(input);
 if(!values)return {ok:false,message:'Please review all preferences and allergy details.'};
 const session=await verifiedUser();
 if(!session)return {ok:false,message:'Your session has expired. Sign in again.'};
 const {error}=await session.client.rpc('zest_complete_onboarding',{p_experience:values.experience,p_diet:values.diet,p_exclusions:values.exclusions,p_allergy_status:values.allergyStatus,p_allergies:values.allergies,p_language:values.language});
 if(error)return {ok:false,message:'We could not save your preferences. Please try again.'};
 return {ok:true};
}
