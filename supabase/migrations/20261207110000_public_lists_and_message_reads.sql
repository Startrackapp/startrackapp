alter table public.profiles
  add column if not exists lists jsonb not null default '[]'::jsonb;

update public.profiles as profile
set lists = coalesce(app_state.state -> 'lists', '[]'::jsonb)
from public.user_app_state as app_state
where app_state.user_id = profile.id;

alter table public.messages
  add column if not exists read_at timestamptz;

grant update (read_at) on public.messages to authenticated;

drop policy if exists "Recipients mark messages as read" on public.messages;
create policy "Recipients mark messages as read"
  on public.messages for update to authenticated
  using (auth.uid() = recipient_id)
  with check (auth.uid() = recipient_id);
