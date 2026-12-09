create table public.user_preferences (
 user_id uuid primary key references auth.users(id) on delete cascade,
 cooking_experience text not null check (cooking_experience in ('beginner','occasional','experienced','unknown')),
 diet text not null check (diet in ('vegetarian','vegan','eggetarian','non_vegetarian','no_preference','unknown')),
 exclusions text not null default '' check (char_length(exclusions)<=300),
 allergy_status text not null check (allergy_status in ('none','specified','unknown')),
 allergies text not null default '' check (char_length(allergies)<=300),
 language text not null default 'en-IN' check (language in ('en-IN','hi-IN','hinglish')),
 confirmed boolean not null default false,
 updated_at timestamptz not null default now(),
 constraint valid_allergy_details check ((allergy_status='specified' and char_length(btrim(allergies))>0) or (allergy_status<>'specified' and allergies=''))
);
alter table public.user_preferences enable row level security;
revoke all on public.user_preferences from public, anon, authenticated;
grant select, insert, update on public.user_preferences to authenticated;
create policy "Read own preferences" on public.user_preferences for select to authenticated using ((select auth.uid())=user_id);
create policy "Insert own preferences" on public.user_preferences for insert to authenticated with check ((select auth.uid())=user_id);
create policy "Update own preferences" on public.user_preferences for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
grant update(onboarding_completed) on public.profiles to authenticated;
create policy "Complete own profile after preference confirmation" on public.profiles for update to authenticated
 using ((select auth.uid())=id)
 with check ((select auth.uid())=id and onboarding_completed and exists (select 1 from public.user_preferences p where p.user_id=id and p.confirmed));
create function public.zest_complete_onboarding(p_experience text,p_diet text,p_exclusions text,p_allergy_status text,p_allergies text,p_language text)
 returns void language plpgsql security invoker set search_path='' as $$
 declare uid uuid := auth.uid();
 begin
  if uid is null then raise exception 'Authentication required'; end if;
  insert into public.user_preferences(user_id,cooking_experience,diet,exclusions,allergy_status,allergies,language,confirmed,updated_at)
  values(uid,p_experience,p_diet,p_exclusions,p_allergy_status,p_allergies,p_language,true,now())
  on conflict(user_id) do update set cooking_experience=excluded.cooking_experience,diet=excluded.diet,exclusions=excluded.exclusions,allergy_status=excluded.allergy_status,allergies=excluded.allergies,language=excluded.language,confirmed=true,updated_at=now();
  update public.profiles set onboarding_completed=true where id=uid;
  if not found then raise exception 'Profile missing'; end if;
 end;
 $$;
revoke all on function public.zest_complete_onboarding(text,text,text,text,text,text) from public, anon, authenticated;
grant execute on function public.zest_complete_onboarding(text,text,text,text,text,text) to authenticated;
