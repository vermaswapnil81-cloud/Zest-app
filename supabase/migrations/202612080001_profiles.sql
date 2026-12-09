-- Run in Supabase SQL editor or with Supabase CLI migrations.
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default '' check (char_length(display_name) <= 80),
 onboarding_completed boolean not null default false,
 created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
create policy "Users read own profile" on public.profiles for select to authenticated using ((select auth.uid()) = id);
-- Only the trigger creates profiles. Clients cannot set onboarding_completed.
create or replace function public.zest_create_profile() returns trigger language plpgsql security definer set search_path = '' as $$
begin
 insert into public.profiles(id,display_name) values(new.id, left(coalesce(nullif(new.raw_user_meta_data->>'display_name',''),nullif(new.raw_user_meta_data->>'given_name',''),nullif(new.raw_user_meta_data->>'name',''),''),80)) on conflict(id) do nothing;
 return new;
end;
$$;
revoke all on function public.zest_create_profile() from public, anon, authenticated;
drop trigger if exists zest_auth_user_created on auth.users;
create trigger zest_auth_user_created after insert on auth.users for each row execute function public.zest_create_profile();
-- Backfill for users created before applying migration.
insert into public.profiles(id,display_name) select id,left(coalesce(nullif(raw_user_meta_data->>'display_name',''),nullif(raw_user_meta_data->>'given_name',''),nullif(raw_user_meta_data->>'name',''),''),80) from auth.users on conflict(id) do nothing;
