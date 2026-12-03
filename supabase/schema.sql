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

-- Refresh the API schema cache
notify pgrst, 'reload schema';
