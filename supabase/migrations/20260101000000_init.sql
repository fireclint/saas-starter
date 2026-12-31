-- =============================================================================
-- SaaS starter: tables, access rules and file storage
--
-- How access works here, in two layers:
--   1. GRANT decides which tables the browser may touch at all.
--   2. ROW LEVEL SECURITY decides which rows. Signed-in people only see their own.
-- The server uses the secret key (service_role), which skips layer 2, so only
-- server code may use it.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Lock the door first
-- Nothing created from here on is reachable until a line below grants access.
-- -----------------------------------------------------------------------------

alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  revoke all on functions from anon, authenticated, service_role;
alter default privileges for role postgres
  revoke execute on functions from public;

-- Helper functions live in a schema the API never exposes.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;


-- -----------------------------------------------------------------------------
-- 2. Profiles: one row per person, created automatically when they sign up
-- -----------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (char_length(full_name) <= 120),
  -- Set once, the first time someone gets in. Stops double welcome emails.
  welcomed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "People can read their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create policy "People can update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

grant select on public.profiles to authenticated;
-- Only this column. welcomed_at and the rest belong to the server.
grant update (full_name) on public.profiles to authenticated;
grant select, insert, update, delete on public.profiles to service_role;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    nullif(left(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 120), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Anyone who signed up before this ran gets a profile too.
insert into public.profiles (id)
select id from auth.users
on conflict (id) do nothing;


-- -----------------------------------------------------------------------------
-- 3. Billing: a copy of what Stripe knows
-- People can read their own subscription. Only the server can write it, so
-- nobody can hand themselves a paid plan.
-- -----------------------------------------------------------------------------

create table public.billing_customers (
  user_id uuid not null references auth.users (id) on delete cascade,
  livemode boolean not null, -- Stripe keeps test and real customers apart, so we do too
  stripe_customer_id text not null unique,
  created_at timestamptz not null default now(),
  primary key (user_id, livemode)
);

-- No policies on purpose: server only.
alter table public.billing_customers enable row level security;
grant select, insert, update, delete on public.billing_customers to service_role;

create table public.subscriptions (
  id text primary key, -- Stripe's subscription id (sub_...)
  user_id uuid not null references auth.users (id) on delete cascade,
  livemode boolean not null, -- false if it was bought with a test card
  status text not null, -- Stripe's status: active, trialing, past_due, canceled...
  plan text not null, -- a plan key from src/config/site.ts, such as "pro"
  billing_interval text not null check (billing_interval in ('month', 'year')),
  price_id text not null,
  current_period_end timestamptz,
  cancel_at timestamptz, -- when it will end, if they cancelled
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index subscriptions_user_id_idx on public.subscriptions (user_id);

alter table public.subscriptions enable row level security;

create policy "People can read their own subscription"
  on public.subscriptions for select to authenticated
  using ((select auth.uid()) = user_id);

grant select on public.subscriptions to authenticated;
grant select, insert, update, delete on public.subscriptions to service_role;

create trigger subscriptions_set_updated_at
  before update on public.subscriptions
  for each row execute function private.set_updated_at();

-- Stripe can deliver the same message twice. We remember which ones are done.
create table public.stripe_events (
  id text primary key, -- Stripe's event id (evt_...)
  type text not null,
  processed_at timestamptz not null default now()
);

-- No policies on purpose: server only.
alter table public.stripe_events enable row level security;
grant select, insert, update, delete on public.stripe_events to service_role;


-- -----------------------------------------------------------------------------
-- 4. Purchase tracking: what we need to report a sale to GA4, Meta and PostHog
-- A row is only saved when the visitor agreed to tracking. The personal parts
-- are wiped as soon as the sale is reported or the checkout expires.
-- -----------------------------------------------------------------------------

create table public.checkout_tracking (
  session_id text primary key, -- Stripe's checkout id (cs_...)
  user_id uuid not null references auth.users (id) on delete cascade,
  allow_analytics boolean not null default false,
  allow_marketing boolean not null default false,
  ga_client_id text,
  ga_session_id text,
  fbp text,
  fbc text,
  ip_address text,
  user_agent text,
  source_url text,
  reported_at timestamptz,
  created_at timestamptz not null default now()
);

create index checkout_tracking_user_id_idx on public.checkout_tracking (user_id);

-- No policies on purpose: server only.
alter table public.checkout_tracking enable row level security;
grant select, insert, update, delete on public.checkout_tracking to service_role;


-- -----------------------------------------------------------------------------
-- 5. AI usage: how many times each person used the AI feature this month
-- -----------------------------------------------------------------------------

create table public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  month date not null, -- first day of the month, UTC
  used integer not null default 0 check (used >= 0),
  primary key (user_id, month)
);

alter table public.ai_usage enable row level security;

create policy "People can read their own usage"
  on public.ai_usage for select to authenticated
  using ((select auth.uid()) = user_id);

grant select on public.ai_usage to authenticated;
grant select, insert, update, delete on public.ai_usage to service_role;

-- Takes one credit if any are left. Returns how many are used, or null when the
-- limit is reached. One statement, so two clicks at once cannot sneak past it.
create function public.claim_ai_credit(p_user_id uuid, p_limit integer)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_used integer;
begin
  if p_limit <= 0 then
    return null;
  end if;

  insert into public.ai_usage as usage (user_id, month, used)
  values (p_user_id, date_trunc('month', now() at time zone 'utc')::date, 1)
  on conflict (user_id, month) do update
    set used = usage.used + 1
    where usage.used < p_limit
  returning usage.used into v_used;

  return v_used;
end;
$$;

-- Gives the credit back when the AI call fails.
create function public.release_ai_credit(p_user_id uuid)
returns void
language sql
set search_path = ''
as $$
  update public.ai_usage
  set used = greatest(used - 1, 0)
  where user_id = p_user_id
    and month = date_trunc('month', now() at time zone 'utc')::date;
$$;

-- Server only. People cannot call these to change their own count.
grant execute on function public.claim_ai_credit(uuid, integer) to service_role;
grant execute on function public.release_ai_credit(uuid) to service_role;


-- -----------------------------------------------------------------------------
-- 6. Example feature table: saved ad scripts
-- Copy this section when you add your own tables. It is the full pattern:
-- table, index, row level security, one policy per action, grants.
-- -----------------------------------------------------------------------------

create table public.ad_scripts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  product text not null check (char_length(product) between 1 and 500),
  audience text not null check (char_length(audience) between 1 and 300),
  content text not null check (char_length(content) <= 40000),
  created_at timestamptz not null default now()
);

create index ad_scripts_user_id_created_at_idx
  on public.ad_scripts (user_id, created_at desc);

alter table public.ad_scripts enable row level security;

create policy "People can read their own scripts"
  on public.ad_scripts for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "People can save their own scripts"
  on public.ad_scripts for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "People can delete their own scripts"
  on public.ad_scripts for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, delete on public.ad_scripts to authenticated;
grant select, insert, update, delete on public.ad_scripts to service_role;


-- -----------------------------------------------------------------------------
-- 7. File storage: a private bucket with one folder per person
-- Files are saved as "<user id>/<file name>", and people only reach their own
-- folder. Limits: 25 MB per file, 20 files each, and only the types listed.
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'files',
  'files',
  false,
  26214400,
  -- Leave SVG and HTML out. Those can carry code that runs when someone opens them.
  array[
    'image/png', 'image/jpeg', 'image/webp', 'image/gif',
    'video/*', 'audio/*', 'application/pdf'
  ]
)
on conflict (id) do nothing;

create function private.my_file_count()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer
  from storage.objects
  where bucket_id = 'files'
    and (storage.foldername(name))[1] = (select auth.uid())::text;
$$;

grant execute on function private.my_file_count() to authenticated;

create policy "People can see their own files"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "People can upload to their own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select private.my_file_count()) < 20
    -- A login can outlive a deleted account by up to an hour. No new files from those.
    and exists (select 1 from public.profiles where id = (select auth.uid()))
  );

create policy "People can delete their own files"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
