export const experienceOptions = [
 ['beginner','Just starting out'],['occasional','I cook sometimes'],['experienced','I cook confidently'],['unknown','Not sure yet']
] as const;
export const dietOptions = [
 ['vegetarian','Vegetarian'],['vegan','Vegan'],['eggetarian','Eggetarian'],['non_vegetarian','Non-vegetarian'],['no_preference','No preference'],['unknown','Not sure']
] as const;
export const allergyOptions = [['none','No known allergies'],['specified','I have allergies'],['unknown','Not sure']] as const;
export const languageOptions = [['en-IN','English'],['hi-IN','Hindi'],['hinglish','Hinglish']] as const;
export type Preferences = {experience:string;diet:string;exclusions:string;allergyStatus:string;allergies:string;language:string};
const valid=(value:unknown, options:readonly (readonly [string,string])[])=>typeof value==='string'&&options.some(([id])=>id===value);
export function validatePreferences(value:unknown):Preferences|null{
 if(!value||typeof value!=='object')return null;
 const x=value as Record<string,unknown>;
 if(!valid(x.experience,experienceOptions)||!valid(x.diet,dietOptions)||!valid(x.allergyStatus,allergyOptions)||!valid(x.language,languageOptions)||typeof x.exclusions!=='string'||typeof x.allergies!=='string')return null;
 const allergies=x.allergies.trim(),exclusions=x.exclusions.trim();
 if(allergies.length>300||exclusions.length>300||(x.allergyStatus==='specified'?!allergies:!!allergies))return null;
 return {experience:x.experience as string,diet:x.diet as string,exclusions,allergyStatus:x.allergyStatus as string,allergies,language:x.language as string};
}
export const optionLabel=(options:readonly (readonly [string,string])[],id:string)=>options.find(x=>x[0]===id)?.[1]??'Not selected';
