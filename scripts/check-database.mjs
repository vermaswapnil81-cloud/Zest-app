import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const db = new PGlite();
await db.exec(`
create role anon;
create role authenticated;
create schema auth;
create table auth.users(id uuid primary key, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as $$select current_setting('request.jwt.claim.sub',true)::uuid$$;
grant usage on schema auth to authenticated,anon;`);
for (const f of readdirSync('supabase/migrations').sort())
  await db.exec(readFileSync('supabase/migrations/' + f, 'utf8'));
let a = '00000000-0000-0000-0000-000000000001',
  b = '00000000-0000-0000-0000-000000000002';
await db.exec(
  `insert into auth.users values('${a}','{"display_name":"Alpha"}'),('${b}','{}');set role authenticated;set request.jwt.claim.sub='${a}';select public.zest_complete_onboarding('beginner','vegan','','none','','en-IN');insert into kitchens values('${a}','{"saved":["bowl"]}');`,
);
assert.deepEqual((await db.query('select display_name,onboarding_completed from profiles')).rows, [
  { display_name: 'Alpha', onboarding_completed: true },
]);
assert.equal((await db.query('select data from kitchens')).rows[0].data.saved[0], 'bowl');
await db.exec(`set request.jwt.claim.sub='${b}'`);
assert.equal((await db.query('select * from kitchens')).rows.length, 0);
assert.equal((await db.query('select * from user_preferences')).rows.length, 0);
await assert.rejects(db.exec(`insert into kitchens values('${a}','{}')`), /row-level security/);
await db.exec('set role anon');
await assert.rejects(db.exec('select * from kitchens'), /permission denied/);
console.log('PASS profile trigger, preferences, kitchen storage, account isolation, guest restrictions');
await db.close();
