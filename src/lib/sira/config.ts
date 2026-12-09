import 'server-only';
export function voicePilotEnabled(userId:string){
 return process.env.SIRA_REALTIME_ENABLED==='true' && !!process.env.OPENAI_API_KEY && (process.env.SIRA_TEST_USER_IDS??'').split(',').map(v=>v.trim()).includes(userId);
}
