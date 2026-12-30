# Narrative Radar

A worldwide news and narrative discovery dashboard built with Next.js.

## Current capabilities
- Global headline discovery across 10 topic desks: politics, AI and technology, entertainment, animals and wildlife, Japan and anime, China and Asia, science and space, business, internet culture, and sports and gaming.
- Regional headline searches spanning North America, South America, Europe, Africa, Asia Pacific, the Middle East, and worldwide coverage.
- Dedicated local-news searches for all 50 US states, with an interactive state filter.
- Headline deduplication, source links, timestamps, topic filters, and text search.
- Bounded feed-fetch concurrency, per-request timeouts, short-lived in-process caching, and visible feed health.

## Run locally
```bash
npm install
npm run dev
```
Open http://localhost:3000.

## Deploy
Import this GitHub repository into Vercel as a Next.js project. No environment variables are required for the current RSS-only mode.

## Data and coverage notes
The current collector uses Google News RSS search feeds. It runs searches for each US state as well as global topics and regions. This is broad state-level discovery, not a guarantee that every city, county, local outlet, or breaking story is indexed. Feed availability, language, ranking, and regional coverage vary. Open the linked original source to verify details.

The current version fetches on demand and uses a short-lived, instance-local cache. It does not yet retain a historical story database, run a validated momentum model, or send alerts while the site is closed. The Supabase migration in `supabase/migrations` prepares the persistent data model; it becomes active only after a Supabase project is connected, the migration is applied, and server-side environment variables are configured.

## Planned intelligence pipeline
1. Collect and normalize source observations.
2. Preserve story history and source-level evidence.
3. Group related coverage into candidate narratives.
4. Calculate transparent momentum indicators from repeated observations over time.
5. Add a catalyst calendar, watchlists, and user-configured alerts.

A headline is a discovery lead, not a confirmed narrative or catalyst. Compare independent sources, check publication times, and preserve links to original reporting.
