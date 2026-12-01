create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null default 'Startracker',
  handle text not null unique,
  bio text not null default '',
  avatar_url text not null default '',
  banner_url text not null default '',
  primary_color text not null default '#222222',
  text_color text not null default '#fff7de',
  top_artists jsonb not null default '[]'::jsonb,
  top_albums jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_app_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  album jsonb not null,
  rating numeric(2, 1) not null check (rating >= 0 and rating <= 5),
  comment text not null default '',
  target_track_title text,
  tags jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists reviews_created_at_idx on public.reviews (created_at desc);
create index if not exists reviews_author_id_idx on public.reviews (author_id);

create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles (id) on delete cascade,
  addressee_id uuid not null references public.profiles (id) on delete cascade,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  constraint friendships_not_self check (requester_id <> addressee_id)
);

create unique index if not exists friendships_one_per_pair_idx
  on public.friendships (
    least(requester_id, addressee_id),
    greatest(requester_id, addressee_id)
  );
create index if not exists friendships_requester_idx on public.friendships (requester_id);
create index if not exists friendships_addressee_idx on public.friendships (addressee_id);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles (id) on delete cascade,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  text text,
  shared_album jsonb,
  created_at timestamptz not null default now(),
  constraint messages_not_empty check (
    (text is not null and length(trim(text)) > 0) or shared_album is not null
  ),
  constraint messages_not_self check (sender_id <> recipient_id)
);

create index if not exists messages_sender_recipient_created_idx
  on public.messages (sender_id, recipient_id, created_at);
create index if not exists messages_recipient_sender_created_idx
  on public.messages (recipient_id, sender_id, created_at);

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  base_handle text;
begin
  base_handle := lower(regexp_replace(
    coalesce(new.raw_user_meta_data ->> 'username', 'startracker'),
    '[^a-zA-Z0-9]+',
    '-',
    'g'
  ));
  base_handle := trim(both '-' from base_handle);
  if base_handle = '' then
    base_handle := 'startracker';
  end if;

  insert into public.profiles (id, username, handle)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'username'), ''), 'Startracker'),
    '@' || base_handle || '-' || left(new.id::text, 8)
  );
  return new;
end;
$$;

drop trigger if exists create_profile_after_signup on auth.users;
create trigger create_profile_after_signup
  after insert on auth.users
  for each row execute procedure public.create_profile_for_new_user();

insert into public.profiles (id, username, handle)
select
  users.id,
  coalesce(nullif(trim(users.raw_user_meta_data ->> 'username'), ''), 'Startracker'),
  '@' || coalesce(
    nullif(
      trim(both '-' from lower(regexp_replace(
        coalesce(users.raw_user_meta_data ->> 'username', 'startracker'),
        '[^a-zA-Z0-9]+',
        '-',
        'g'
      ))),
      ''
    ),
    'startracker'
  ) || '-' || left(users.id::text, 8)
from auth.users as users
on conflict (id) do nothing;

create or replace function public.accept_friend_request(request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.friendships
  set accepted_at = now()
  where id = request_id
    and addressee_id = auth.uid()
    and accepted_at is null;

  if not found then
    raise exception 'Friend request not found or already handled';
  end if;
end;
$$;

revoke all on function public.accept_friend_request(uuid) from public;
grant execute on function public.accept_friend_request(uuid) to authenticated;

alter table public.profiles enable row level security;
alter table public.user_app_state enable row level security;
alter table public.reviews enable row level security;
alter table public.friendships enable row level security;
alter table public.messages enable row level security;

grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.user_app_state to authenticated;
grant select, insert, update, delete on public.reviews to authenticated;
grant select, insert, delete on public.friendships to authenticated;
grant select, insert on public.messages to authenticated;

drop policy if exists "Signed-in users can read profiles" on public.profiles;
create policy "Signed-in users can read profiles"
  on public.profiles for select to authenticated
  using (auth.uid() is not null);
drop policy if exists "Users can update their profile" on public.profiles;
create policy "Users can update their profile"
  on public.profiles for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Users manage their own app state" on public.user_app_state;
create policy "Users manage their own app state"
  on public.user_app_state for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Signed-in users can read reviews" on public.reviews;
create policy "Signed-in users can read reviews"
  on public.reviews for select to authenticated
  using (auth.uid() is not null);
drop policy if exists "Users create their own reviews" on public.reviews;
create policy "Users create their own reviews"
  on public.reviews for insert to authenticated
  with check (auth.uid() = author_id);
drop policy if exists "Users update their own reviews" on public.reviews;
create policy "Users update their own reviews"
  on public.reviews for update to authenticated
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);
drop policy if exists "Users delete their own reviews" on public.reviews;
create policy "Users delete their own reviews"
  on public.reviews for delete to authenticated
  using (auth.uid() = author_id);

drop policy if exists "Participants can read friendships" on public.friendships;
create policy "Participants can read friendships"
  on public.friendships for select to authenticated
  using (auth.uid() in (requester_id, addressee_id));
drop policy if exists "Users can send friend requests" on public.friendships;
create policy "Users can send friend requests"
  on public.friendships for insert to authenticated
  with check (auth.uid() = requester_id and requester_id <> addressee_id);
drop policy if exists "Participants can delete friendships" on public.friendships;
create policy "Participants can delete friendships"
  on public.friendships for delete to authenticated
  using (auth.uid() in (requester_id, addressee_id));

drop policy if exists "Friends can read messages" on public.messages;
create policy "Friends can read messages"
  on public.messages for select to authenticated
  using (
    auth.uid() in (sender_id, recipient_id)
    and exists (
      select 1
      from public.friendships f
      where f.accepted_at is not null
        and (
          (f.requester_id = messages.sender_id and f.addressee_id = messages.recipient_id)
          or (f.requester_id = messages.recipient_id and f.addressee_id = messages.sender_id)
        )
    )
  );
drop policy if exists "Friends can send messages" on public.messages;
create policy "Friends can send messages"
  on public.messages for insert to authenticated
  with check (
    auth.uid() = sender_id
    and exists (
      select 1
      from public.friendships f
      where f.accepted_at is not null
        and (
          (f.requester_id = sender_id and f.addressee_id = recipient_id)
          or (f.requester_id = recipient_id and f.addressee_id = sender_id)
        )
    )
  );

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.friendships;
    exception when duplicate_object then
      null;
    end;
    begin
      alter publication supabase_realtime add table public.messages;
    exception when duplicate_object then
      null;
    end;
    begin
      alter publication supabase_realtime add table public.reviews;
    exception when duplicate_object then
      null;
    end;
  end if;
end;
$$;
