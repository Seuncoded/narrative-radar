# Narrative Radar

A global narrative discovery dashboard built with Next.js and designed for Vercel.

## What it does
- Pulls current headlines from Google News RSS across 10 research channels.
- Refreshes on page load and every 30 minutes while the dashboard is open.
- Lets you filter channels and search headline text.
- Links each headline back to its source coverage.

## Run locally
```bash
npm install
npm run dev
```
Open http://localhost:3000.

## Deploy to Vercel
Import this GitHub repository in Vercel and deploy with the default Next.js settings. No environment variables are required for the current RSS-powered version.

## Important limitations
This first version fetches headlines on demand; it does not yet store historical stories, score narrative momentum, or run background research while nobody is using the site. Vercel scheduled jobs and persistent storage can be added in a next iteration. Headlines are discovery leads, not verified catalysts. Always open and assess the linked reporting.

## Data source
Google News RSS search feeds. Feed availability and coverage can vary by topic and region.