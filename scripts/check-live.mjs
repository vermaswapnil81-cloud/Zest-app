// Run in the deployment environment. Log coarse checks only. Never print service errors or tokens.
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
const e = process.env;
const log = (...args) => console.log('ZEST_CHECK', ...args);
const opts = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };
async function run() {
  let passed = false;
  const url = e.NEXT_PUBLIC_SUPABASE_URL?.trim(),
    key = e.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (
    !url ||
    !key ||
    url !== e.SUPABASE_URL?.trim() ||
    !/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)
  ) {
    log('project settings missing or mismatched');
    return;
  }
  const result = await fetch(url + '/auth/v1/settings', {
    headers: { apikey: key },
    signal: AbortSignal.timeout(8000),
  });
  if (!result.ok) {
    log('auth settings', result.status);
    return;
  }
  const settings = await result.json();
  log(
    'auth',
    result.status,
    'email',
    !!settings.external?.email,
    'google',
    !!settings.external?.google,
    'signup',
    !settings.disable_signup,
  );
  const adminKey = e.SUPABASE_SECRET_KEY || e.SUPABASE_SERVICE_ROLE_KEY;
  if (!adminKey) {
    log('admin unavailable');
    return;
  }
  const admin = createClient(url, adminKey, opts);
  let ready = true;
  for (const [table, columns] of [
    ['profiles', 'id,display_name,onboarding_completed'],
    ['user_preferences', 'user_id,confirmed'],
    ['kitchens', 'user_id,data'],
  ]) {
    const check = await admin.from(table).select(columns).limit(0);
    log(table, check.status);
    ready &&= !check.error;
  }
  if (!ready || !process.argv.includes('--round-trip')) return;
  // Generate an OTP for one disposable fixture, without sending mail to anyone.
  const email = 'zest-check-' + randomUUID() + '@example.com';
  const fixture = await admin.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: { display_name: 'Zest test' },
  });
  if (fixture.error || fixture.data.user?.email !== email) {
    log('create fixture failed', fixture.error?.status);
    return;
  }
  const id = fixture.data.user.id;
  try {
    const issued = await admin.auth.admin.generateLink({ type: 'magiclink', email });
    if (issued.error || issued.data.user.id !== id) {
      log('issue OTP failed');
      return;
    }
    const token = issued.data.properties.email_otp;
    log('OTP length', token.length);
    const first = createClient(url, key, opts);
    const verified = await first.auth.verifyOtp({ email, token, type: 'email' });
    if (verified.error || verified.data.user?.id !== id) {
      log('OTP failed');
      return;
    }
    log('OTP verified');
    const { error } = await first.rpc('zest_complete_onboarding', {
      p_experience: 'beginner',
      p_diet: 'vegan',
      p_exclusions: '',
      p_allergy_status: 'none',
      p_allergies: '',
      p_language: 'en-IN',
    });
    const profile = await first.from('profiles').select('onboarding_completed').eq('id', id).single();
    if (error || !profile.data?.onboarding_completed) {
      log('setup failed', error?.code);
      return;
    }
    const data = {
      saved: ['matar'],
      cooked: [],
      shopping: [],
      checked: [],
      plan: [],
      pantry: [],
      name: 'Test',
      vegan: false,
    };
    const write = await first.from('kitchens').upsert({ user_id: id, data });
    if (write.error) {
      log('write failed', write.status);
      return;
    }
    const second = createClient(url, key, opts);
    const refreshed = await second.auth.refreshSession({
      refresh_token: verified.data.session.refresh_token,
    });
    if (refreshed.data.user?.id !== id) {
      log('refresh failed');
      return;
    }
    const read = await second.from('kitchens').select('data').eq('user_id', id).single();
    log(
      'setup, refresh and kitchen round trip',
      read.data?.data?.saved?.[0] === 'matar' ? 'PASS' : 'FAIL',
    );
    passed = read.data?.data?.saved?.[0] === 'matar';
    await second.auth.signOut();
  } finally {
    const removed = await admin.auth.admin.deleteUser(id);
    log('fixture cleanup', removed.error ? 'FAILED' : 'PASS');
    if (removed.error) passed = false;
  }
  return passed;
}
if (process.argv.includes('--manual')) {
  if (!(await run().catch(() => log('provider check unavailable')))) process.exitCode = 1;
}
