export type HomeAssetKey='orb'|'food'|'profile'|'mic'|'sira'|'explore'|'meal-plan'|'kitchen';
export type HomeAssetMap=Partial<Record<HomeAssetKey,string>>;
export const homeAssetFiles:Record<HomeAssetKey,string>={
 orb:'sira-orb.svg',food:'matar-paneer.png',profile:'profile.png',mic:'mic.svg',sira:'sira.svg',explore:'explore.svg','meal-plan':'meal-plan.svg',kitchen:'kitchen.svg'
};
