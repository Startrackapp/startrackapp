alter table public.profiles
  add column if not exists collection jsonb not null default '[]'::jsonb;

update public.profiles as profile
set collection = coalesce(app_state.state -> 'collection', '[]'::jsonb)
from public.user_app_state as app_state
where app_state.user_id = profile.id;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.profiles;
    exception when duplicate_object then
      null;
    end;
  end if;
end;
$$;
