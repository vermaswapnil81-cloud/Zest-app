import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { authConfig } from './config';
export async function authClient() {
  const cfg = authConfig();
  if (!cfg) return null;
  const jar = await cookies();
  return createServerClient(cfg.url, cfg.key, {
    cookieOptions: { httpOnly: true, secure: cfg.secure, sameSite: 'lax', path: '/' },
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (entries) => {
        try { entries.forEach(({name, value, options}) => jar.set(name, value, {...options, httpOnly:true, secure:cfg.secure,sameSite:'lax',path:'/'})); }
        catch { /* Server components cannot write cookies; proxy handles refresh. */ }
      }
    }
  });
}
export async function verifiedUser() {
  const client = await authClient();
  if (!client) return null;
  const {data,error} = await client.auth.getUser();
  return error || !data.user ? null : {client,user:data.user};
}
export async function getProfile() {
  const session = await verifiedUser();
  if (!session) return null;
  const {client,user} = session;
  const {data,error} = await client.from('profiles').select('id,display_name,onboarding_completed').eq('id',user.id).maybeSingle();
  if (error) return {...session,profile:null,profileError:true};
  if (data) return {...session,profile:data,profileError:false};
  // The trigger is the primary provisioning path. Missing rows are reported, not silently faked.
  return {...session,profile:null,profileError:true};
}
