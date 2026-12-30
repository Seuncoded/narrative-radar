# Narrative Radar

A worldwide news and narrative discovery dashboard built with Next.js.

## Current capabilities
- Global headline discovery across 10 topic desks: politics, AI and technology, entertainment, animals and wildlife, Japan and anime, China and Asia, science and space, business, internet culture, and sports and gaming.
- Regional headline searches spanning North America, South America, Europe, Africa, Asia Pacific, the Middle East, and worldwide coverage.
- Dedicated local-news searches for **all 50 US states**, with an interactive state filter.
- Headline deduplication, source links, timestamps, topic filters, and text search.\n- Bounded feed-fetch concurrency to reduce upstream request bursts.\n- Short-lived in-process response caching and a visible feed health summary (successful versus attempted feeds).
- Responsive dark navy and teal intelligence-desk interface.

## Run locally
```bash
npm install
npm run dev
```
Open http://localhost:3000.

## Deploy
Import this GitHub repository into Vercel and deploy it as a Next.js project. No environment variables are currently required.

## Data and coverage notes
The current collector uses Google News RSS search feeds. It runs searches for each US state as well as global topics and regions. This is broad state-level discovery, not a guarantee that every city, county, local outlet, or breaking story is indexed. Feed availability, language, ranking, and regional coverage vary. Open the linked original source to verify details.

The current version fetches on demand, uses a short-lived in-process cache, and refreshes while the dashboard is open. The cache is instance-local and is not a durable shared store. It does not yet retain a historical story database, run a proven momentum model, or send alerts while the site is closed. Those capabilities require persistent storage and a scheduled background collector, which should be configured after the deployment and database provider are connected.

## Research standard
A headline is a discovery lead, not a confirmed narrative or catalyst. Compare independent sources, check publication times, and preserve links to original reporting.
