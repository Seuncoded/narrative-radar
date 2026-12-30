-- Narrative Radar: initial persistent intelligence schema
-- Apply in a Supabase SQL editor or migration workflow.

create extension if not exists pgcrypto;

create table if not exists public.sources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  canonical_url text not null unique,
  source_type text not null default 'rss',
  region text,
  country_code text,
  language text default 'en',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  canonical_url text not null unique,
  title text not null,
  normalized_title text not null,
  summary text,
  category text,
  region text,
  country_code text,
  state text,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists stories_last_seen_idx on public.stories (last_seen_at desc);
create index if not exists stories_category_last_seen_idx on public.stories (category, last_seen_at desc);
create index if not exists stories_state_last_seen_idx on public.stories (state, last_seen_at desc);
create index if not exists stories_normalized_title_idx on public.stories (normalized_title);

create table if not exists public.story_observations (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories(id) on delete cascade,
  source_id uuid references public.sources(id) on delete set null,
  source_url text not null,
  source_title text,
  observed_at timestamptz not null default now(),
  published_at timestamptz,
  raw_payload jsonb not null default '{}'::jsonb,
  unique (story_id, source_url)
);

create index if not exists story_observations_story_observed_idx
  on public.story_observations (story_id, observed_at desc);
create index if not exists story_observations_source_observed_idx
  on public.story_observations (source_id, observed_at desc);

create table if not exists public.narrative_clusters (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  category text,
  region text,
  status text not null default 'candidate' check (status in ('candidate', 'watching', 'developing', 'archived')),
  confidence numeric(5,4) check (confidence between 0 and 1),
  momentum_score numeric(8,3),
  first_detected_at timestamptz not null default now(),
  last_updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.narrative_story_links (
  narrative_id uuid not null references public.narrative_clusters(id) on delete cascade,
  story_id uuid not null references public.stories(id) on delete cascade,
  linked_at timestamptz not null default now(),
  primary key (narrative_id, story_id)
);

create table if not exists public.catalysts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  category text,
  region text,
  starts_at timestamptz,
  ends_at timestamptz,
  source_url text,
  confidence numeric(5,4) check (confidence between 0 and 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists catalysts_starts_at_idx on public.catalysts (starts_at);

create table if not exists public.collection_runs (
  id uuid primary key default gen_random_uuid(),
  collector_name text not null default 'rss',
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  status text not null default 'running' check (status in ('running', 'success', 'partial', 'failed')),
  attempted_count integer not null default 0,
  successful_count integer not null default 0,
  stories_found integer not null default 0,
  error_summary text
);

-- Private-by-default tables. Server-side service-role access is required for
-- collector writes; never expose the service-role key in browser code.
alter table public.sources enable row level security;
alter table public.stories enable row level security;
alter table public.story_observations enable row level security;
alter table public.narrative_clusters enable row level security;
alter table public.narrative_story_links enable row level security;
alter table public.catalysts enable row level security;
alter table public.collection_runs enable row level security;
