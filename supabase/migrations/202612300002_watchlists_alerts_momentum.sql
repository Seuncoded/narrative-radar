-- Narrative Radar: watchlists, alert preferences and momentum history.
-- Apply after 202612300001_initial_intelligence_schema.sql.

create table if not exists public.watchlists (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'My watchlist',
  created_at timestamptz not null default now(),
  unique (owner_id, name)
);

create table if not exists public.watchlist_items (
  id uuid primary key default gen_random_uuid(),
  watchlist_id uuid not null references public.watchlists(id) on delete cascade,
  story_id uuid references public.stories(id) on delete cascade,
  narrative_id uuid references public.narrative_clusters(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (story_id is not null or narrative_id is not null)
);

create unique index if not exists watchlist_story_unique_idx
  on public.watchlist_items (watchlist_id, story_id) where story_id is not null;
create unique index if not exists watchlist_narrative_unique_idx
  on public.watchlist_items (watchlist_id, narrative_id) where narrative_id is not null;

create table if not exists public.alert_preferences (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  channel text not null check (channel in ('email', 'telegram', 'in_app')),
  destination text,
  enabled boolean not null default true,
  min_momentum_score numeric(8,3),
  categories text[] not null default '{}',
  regions text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.narrative_momentum_snapshots (
  id uuid primary key default gen_random_uuid(),
  narrative_id uuid not null references public.narrative_clusters(id) on delete cascade,
  measured_at timestamptz not null default now(),
  mention_count integer not null default 0,
  independent_source_count integer not null default 0,
  region_count integer not null default 0,
  momentum_score numeric(8,3),
  methodology_version text not null default 'v1',
  unique (narrative_id, measured_at)
);

create index if not exists momentum_narrative_measured_idx
  on public.narrative_momentum_snapshots (narrative_id, measured_at desc);

alter table public.watchlists enable row level security;
alter table public.watchlist_items enable row level security;
alter table public.alert_preferences enable row level security;
alter table public.narrative_momentum_snapshots enable row level security;

create policy "Owners manage their watchlists"
  on public.watchlists for all
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

create policy "Owners manage watchlist items"
  on public.watchlist_items for all
  using (exists (select 1 from public.watchlists w where w.id = watchlist_id and w.owner_id = auth.uid()))
  with check (exists (select 1 from public.watchlists w where w.id = watchlist_id and w.owner_id = auth.uid()));

create policy "Owners manage alert preferences"
  on public.alert_preferences for all
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- Momentum snapshots are internal research data; no browser role policies are added.
