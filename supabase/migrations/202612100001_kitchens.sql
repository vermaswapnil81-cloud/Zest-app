create table public.kitchens (
 user_id uuid primary key references auth.users(id) on delete cascade,
 data jsonb not null check (jsonb_typeof(data)='object' and octet_length(data::text)<=262144)
);
alter table public.kitchens enable row level security;
revoke all on public.kitchens from public, anon, authenticated;
grant select, insert, update on public.kitchens to authenticated;
create policy own_kitchen on public.kitchens for all to authenticated
 using ((select auth.uid()) = user_id)
 with check ((select auth.uid()) = user_id);
