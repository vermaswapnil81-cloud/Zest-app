// One migration, safe to repeat. Never replace a table or modify existing user data.
import { X509Certificate } from 'node:crypto';
import postgres from 'postgres';
import { readFile } from 'node:fs/promises';
const e = process.env;
async function migrate() {
  if (
    !e.POSTGRES_URL ||
    !e.SUPABASE_PROJECT_REF ||
    e.NEXT_PUBLIC_SUPABASE_URL !== 'https://' + e.SUPABASE_PROJECT_REF + '.supabase.co'
  )
    return;
  const uri = new URL(e.POSTGRES_URL);
  if (!uri.hostname.endsWith('.supabase.com') && !uri.hostname.endsWith('.supabase.co')) return;
  if (
    !uri.username.endsWith('.' + e.SUPABASE_PROJECT_REF) &&
    uri.hostname !== 'db.' + e.SUPABASE_PROJECT_REF + '.supabase.co'
  )
    return;
  uri.search = '';
  const result = await fetch(
    'https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt',
    { signal: AbortSignal.timeout(10000) },
  );
  if (!result.ok) {
    console.log('ZEST_CHECK certificate unavailable', result.status);
    return;
  }
  const ca = await result.text();
  const cert = new X509Certificate(ca);
  if (!cert.ca || !cert.subject.toLowerCase().includes('supabase')) {
    console.log('ZEST_CHECK invalid CA');
    return;
  }
  const sql = postgres(uri.toString(), {
    max: 1,
    connect_timeout: 10,
    prepare: false,
    ssl: { ca, rejectUnauthorized: true },
    onnotice: () => {},
  });
  try {
    const migration = await readFile(
      new URL('../supabase/migrations/202612100001_kitchens.sql', import.meta.url),
      'utf8',
    );
    await sql.begin(async (tx) => {
      await tx`set local lock_timeout='4s'`;
      await tx`select pg_advisory_xact_lock(202612100001)`;
      const [schema] =
        await tx`select to_regclass('public.kitchens') is null as missing, to_regclass('public.user_preferences') is not null as configured`;
      if (!schema.configured) throw new Error('Apply prerequisite migrations first');
      if (schema.missing) {
        await tx.unsafe(migration).simple();
        await tx`notify pgrst, 'reload schema'`;
      }
    });
    console.log('ZEST_CHECK kitchen migration complete');
    return true;
  } finally {
    await sql.end({ timeout: 3 });
  }
}
if (process.argv.includes('--apply')) {
  if (
    !(await migrate().catch((err) =>
      console.log(
        'ZEST_CHECK migration failed',
        /^[A-Z_0-9]{3,40}$/.test(err.code) ? err.code : 'unknown',
      ),
    ))
  )
    process.exitCode = 1;
}
