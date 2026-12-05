-- Run this once in Supabase → SQL Editor.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique
    check (username ~ '^[a-z0-9_]{3,20}$')
    check (username not in ('dashboard','login','auth','api','demo','admin','app','static','_next')),
  created_at timestamptz not null default now()
);

create table if not exists public.surprises (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9-]{2,40}$'),
  recipient_name text not null check (char_length(recipient_name) between 1 and 40),
  sender_name text check (sender_name is null or char_length(sender_name) <= 40),
  passcode text not null check (passcode ~ '^[0-9]{3,8}$'),
  left_photo text,   -- female photo
  right_photo text,  -- male photo
  created_at timestamptz not null default now(),
  unique (owner_id, slug)
);

-- Added later (safe to re-run): genders, hint, letter text, photos by role
alter table public.profiles add column if not exists gender text check (gender in ('male','female'));
alter table public.surprises
  add column if not exists receiver_gender text check (receiver_gender in ('male','female')),
  add column if not exists hint text check (hint is null or char_length(hint) <= 120),
  add column if not exists letter_text text check (letter_text is null or char_length(letter_text) <= 3000),
  add column if not exists sender_photo text,
  add column if not exists receiver_photo text;

alter table public.profiles enable row level security;
alter table public.surprises enable row level security;

drop policy if exists "own profile read" on public.profiles;
drop policy if exists "own profile insert" on public.profiles;
drop policy if exists "own profile update" on public.profiles;
create policy "own profile read" on public.profiles for select using (auth.uid() = id);
create policy "own profile insert" on public.profiles for insert with check (auth.uid() = id);
create policy "own profile update" on public.profiles for update using (auth.uid() = id);

drop policy if exists "own surprises all" on public.surprises;
create policy "own surprises all" on public.surprises
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- Public page data (never returns the passcode)
drop function if exists public.get_public_surprise(text, text);
create function public.get_public_surprise(p_username text, p_slug text)
returns table (
  recipient_name text, sender_name text, sender_gender text, receiver_gender text,
  sender_photo text, receiver_photo text, hint text, letter_text text, code_length int
)
language sql stable security definer set search_path = public as $$
  select s.recipient_name, s.sender_name, p.gender, s.receiver_gender,
         s.sender_photo, s.receiver_photo, s.hint, s.letter_text, char_length(s.passcode)
  from public.surprises s
  join public.profiles p on p.id = s.owner_id
  where p.username = lower(p_username) and s.slug = lower(p_slug)
  limit 1;
$$;

-- Check a typed code without revealing the real one
create or replace function public.verify_surprise(p_username text, p_slug text, p_code text)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.surprises s
    join public.profiles p on p.id = s.owner_id
    where p.username = lower(p_username) and s.slug = lower(p_slug) and s.passcode = p_code
  );
$$;

grant execute on function public.get_public_surprise(text, text) to anon, authenticated;
grant execute on function public.verify_surprise(text, text, text) to anon, authenticated;

-- Photo storage
insert into storage.buckets (id, name, public) values ('photos', 'photos', true)
on conflict (id) do nothing;

drop policy if exists "photos public read" on storage.objects;
drop policy if exists "photos upload own" on storage.objects;
drop policy if exists "photos update own" on storage.objects;
drop policy if exists "photos delete own" on storage.objects;
create policy "photos public read" on storage.objects for select using (bucket_id = 'photos');
create policy "photos upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos update own" on storage.objects for update to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);


-- =====================================================================
-- Custom flowers (6 photos + lines), custom songs, initial audio
-- (safe to re-run)
-- =====================================================================
alter table public.surprises add column if not exists extras jsonb;
alter table public.surprises drop constraint if exists surprises_extras_size;
alter table public.surprises add constraint surprises_extras_size
  check (extras is null or octet_length(extras::text) <= 400000);

-- Public read of the custom data (it contains no passcode)
create or replace function public.get_public_surprise_extras(p_username text, p_slug text)
returns jsonb
language sql stable security definer set search_path = public as $$
  select s.extras
  from public.surprises s
  join public.profiles p on p.id = s.owner_id
  where p.username = lower(p_username) and s.slug = lower(p_slug)
  limit 1;
$$;
grant execute on function public.get_public_surprise_extras(text, text) to anon, authenticated;

-- Audio storage (songs + initial audio), max 20 MB per file
insert into storage.buckets (id, name, public, file_size_limit)
values ('audio', 'audio', true, 20971520)
on conflict (id) do update set file_size_limit = 20971520;

drop policy if exists "audio public read" on storage.objects;
drop policy if exists "audio upload own" on storage.objects;
drop policy if exists "audio update own" on storage.objects;
drop policy if exists "audio delete own" on storage.objects;
create policy "audio public read" on storage.objects for select using (bucket_id = 'audio');
create policy "audio upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'audio' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "audio update own" on storage.objects for update to authenticated
  using (bucket_id = 'audio' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "audio delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'audio' and (storage.foldername(name))[1] = auth.uid()::text);

-- =====================================================================
-- Lock code is exactly 4 digits. NOT VALID = enforced for new / changed rows,
-- existing surprises with an older code length keep working.
-- =====================================================================
alter table public.surprises drop constraint if exists surprises_passcode_check;
alter table public.surprises drop constraint if exists surprises_passcode_4_digits;
alter table public.surprises add constraint surprises_passcode_4_digits
  check (passcode ~ '^[0-9]{4}$') not valid;

-- =====================================================================
-- Song library: My Uploads, Marketplace, Saved songs (safe to re-run)
-- =====================================================================
create table if not exists public.songs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  artist text check (artist is null or char_length(artist) <= 80),
  audio_url text not null,
  cover_url text,
  lyrics jsonb,
  is_public boolean not null default false,   -- shown in the Marketplace
  save_count int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.saved_songs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  source_song_id uuid references public.songs(id) on delete set null,
  title text not null check (char_length(title) between 1 and 80),
  artist text check (artist is null or char_length(artist) <= 80),
  audio_url text not null,
  cover_url text,
  lyrics jsonb,
  created_at timestamptz not null default now(),
  unique (user_id, source_song_id)
);

alter table public.songs enable row level security;
alter table public.saved_songs enable row level security;

drop policy if exists "own songs all" on public.songs;
create policy "own songs all" on public.songs
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "own saved songs all" on public.saved_songs;
create policy "own saved songs all" on public.saved_songs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Marketplace: public songs of OTHER users (with the uploader's username)
drop function if exists public.list_marketplace_songs(text, int, int);
create function public.list_marketplace_songs(p_query text default '', p_limit int default 20, p_offset int default 0)
returns table (
  id uuid, title text, artist text, audio_url text, cover_url text, lyrics jsonb,
  username text, save_count int, already_saved boolean
)
language sql stable security definer set search_path = public as $$
  select s.id, s.title, s.artist, s.audio_url, s.cover_url, s.lyrics, p.username, s.save_count,
         exists (select 1 from public.saved_songs v where v.user_id = auth.uid() and v.source_song_id = s.id)
  from public.songs s
  join public.profiles p on p.id = s.owner_id
  where s.is_public
    and auth.uid() is not null
    and s.owner_id <> auth.uid()
    and (coalesce(p_query, '') = ''
         or s.title ilike '%' || p_query || '%'
         or coalesce(s.artist, '') ilike '%' || p_query || '%')
  order by s.save_count desc, s.created_at desc
  limit least(greatest(p_limit, 1), 50) offset greatest(p_offset, 0);
$$;

-- Save a marketplace song into my "Saved" list (copy, so I can edit it freely)
create or replace function public.save_marketplace_song(p_song_id uuid)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_song public.songs;
  v_id uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select * into v_song from public.songs
    where id = p_song_id and is_public and owner_id <> auth.uid();
  if not found then raise exception 'song not available'; end if;
  insert into public.saved_songs (user_id, source_song_id, title, artist, audio_url, cover_url, lyrics)
    values (auth.uid(), v_song.id, v_song.title, v_song.artist, v_song.audio_url, v_song.cover_url, v_song.lyrics)
    on conflict (user_id, source_song_id) do nothing
    returning id into v_id;
  if v_id is not null then
    update public.songs set save_count = save_count + 1 where id = v_song.id;
  end if;
  return v_id;
end;
$$;

grant execute on function public.list_marketplace_songs(text, int, int) to authenticated;
grant execute on function public.save_marketplace_song(uuid) to authenticated;

-- =====================================================================
-- Templates: "Love Letter" (default) and "Birthday letter" (safe to re-run)
-- Share links look like /love/<username>/<name> and /birthday/<username>/<name>
-- =====================================================================
alter table public.surprises add column if not exists template text not null default 'love';
alter table public.surprises drop constraint if exists surprises_template_check;
alter table public.surprises add constraint surprises_template_check check (template in ('love','birthday','flower'));

-- Lock code: 4 digits for Love Letter, up to 8 for Birthday letter. NOT VALID = only new / changed rows.
alter table public.surprises drop constraint if exists surprises_passcode_4_digits;
alter table public.surprises drop constraint if exists surprises_passcode_4_8_digits;
alter table public.surprises add constraint surprises_passcode_4_8_digits
  check (passcode ~ '^[0-9]{4,8}$') not valid;

-- New route names can not be used as usernames
do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.profiles'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) like '%dashboard%'
  loop
    execute format('alter table public.profiles drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.profiles drop constraint if exists profiles_username_reserved;
alter table public.profiles add constraint profiles_username_reserved
  check (username not in ('dashboard','login','auth','api','demo','admin','app','static','_next','love','birthday','developer'))
  not valid;

-- Public page data now also tells which template a surprise uses
drop function if exists public.get_public_surprise(text, text);
create function public.get_public_surprise(p_username text, p_slug text)
returns table (
  recipient_name text, sender_name text, sender_gender text, receiver_gender text,
  sender_photo text, receiver_photo text, hint text, letter_text text, code_length int,
  template text
)
language sql stable security definer set search_path = public as $$
  select s.recipient_name, s.sender_name, p.gender, s.receiver_gender,
         s.sender_photo, s.receiver_photo, s.hint, s.letter_text, char_length(s.passcode),
         s.template
  from public.surprises s
  join public.profiles p on p.id = s.owner_id
  where p.username = lower(p_username) and s.slug = lower(p_slug)
  limit 1;
$$;
grant execute on function public.get_public_surprise(text, text) to anon, authenticated;

-- Refresh the API schema cache
notify pgrst, 'reload schema';

-- =====================================================================
-- The same path can be used once PER TEMPLATE, e.g. /jubayer/love/akash and /jubayer/flower/akash
-- (safe to re-run). Unique = owner + template + path instead of owner + path.
-- =====================================================================
do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.surprises'::regclass and contype = 'u'
      and pg_get_constraintdef(oid) = 'UNIQUE (owner_id, slug)'
  loop
    execute format('alter table public.surprises drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.surprises drop constraint if exists surprises_owner_template_slug_key;
alter table public.surprises add constraint surprises_owner_template_slug_key unique (owner_id, template, slug);

-- Public lookups now also take the template of the link (null = any, Love Letter first).
drop function if exists public.get_public_surprise(text, text);
drop function if exists public.get_public_surprise(text, text, text);
create function public.get_public_surprise(p_username text, p_slug text, p_template text default null)
returns table (
  recipient_name text, sender_name text, sender_gender text, receiver_gender text,
  sender_photo text, receiver_photo text, hint text, letter_text text, code_length int,
  template text
)
language sql stable security definer set search_path = public as $$
  select s.recipient_name, s.sender_name, p.gender, s.receiver_gender,
         s.sender_photo, s.receiver_photo, s.hint, s.letter_text, char_length(s.passcode),
         s.template
  from public.surprises s
  join public.profiles p on p.id = s.owner_id
  where p.username = lower(p_username) and s.slug = lower(p_slug)
    and (p_template is null or s.template = p_template)
  order by (s.template = 'love') desc
  limit 1;
$$;

drop function if exists public.get_public_surprise_extras(text, text);
drop function if exists public.get_public_surprise_extras(text, text, text);
create function public.get_public_surprise_extras(p_username text, p_slug text, p_template text default null)
returns jsonb
language sql stable security definer set search_path = public as $$
  select s.extras
  from public.surprises s
  join public.profiles p on p.id = s.owner_id
  where p.username = lower(p_username) and s.slug = lower(p_slug)
    and (p_template is null or s.template = p_template)
  order by (s.template = 'love') desc
  limit 1;
$$;

drop function if exists public.verify_surprise(text, text, text);
drop function if exists public.verify_surprise(text, text, text, text);
create function public.verify_surprise(p_username text, p_slug text, p_code text, p_template text default null)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.surprises s
    join public.profiles p on p.id = s.owner_id
    where p.username = lower(p_username) and s.slug = lower(p_slug) and s.passcode = p_code
      and (p_template is null or s.template = p_template)
  );
$$;

grant execute on function public.get_public_surprise(text, text, text) to anon, authenticated;
grant execute on function public.get_public_surprise_extras(text, text, text) to anon, authenticated;
grant execute on function public.verify_surprise(text, text, text, text) to anon, authenticated;

notify pgrst, 'reload schema';
