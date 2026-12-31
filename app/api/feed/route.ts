import { NextResponse } from "next/server";

export const revalidate = 0;
export const maxDuration = 60;

const topics = [
  ["Politics", "global politics elections government policy"],
  ["AI & Technology", "artificial intelligence AI technology robotics"],
  ["Entertainment", "film television music entertainment culture"],
  ["Animals & Wildlife", "animals wildlife conservation nature"],
  ["Japan & Anime", "Japan anime manga gaming culture"],
  ["China & Asia", "China Asia geopolitics technology"],
  ["Science & Space", "NASA space science astronomy"],
  ["Business", "business companies brands economy"],
  ["Internet Culture", "internet memes viral social media"],
  ["Brand & Fandom", "brand campaigns fan voting popularity contests mascot rankings character merchandise collaborations limited edition pop-ups"],
  ["Sports & Gaming", "sports gaming esports"],
] as const;

const regions = [
  ["North America", "US", "US:en", "North America news"],
  ["South America", "BR", "BR:en", "South America news"],
  ["Europe", "GB", "GB:en", "Europe news"],
  ["Africa", "ZA", "ZA:en", "Africa news"],
  ["Asia Pacific", "SG", "SG:en", "Asia Pacific news"],
  ["Middle East", "AE", "AE:en", "Middle East news"],
  ["Worldwide", "US", "US:en", "world news international"],
] as const;

const states = [
  "Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut", "Delaware", "Florida", "Georgia",
  "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa", "Kansas", "Kentucky", "Louisiana", "Maine", "Maryland",
  "Massachusetts", "Michigan", "Minnesota", "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada", "New Hampshire", "New Jersey",
  "New Mexico", "New York", "North Carolina", "North Dakota", "Ohio", "Oklahoma", "Oregon", "Pennsylvania", "Rhode Island", "South Carolina",
  "South Dakota", "Tennessee", "Texas", "Utah", "Vermont", "Virginia", "Washington", "West Virginia", "Wisconsin", "Wyoming",
] as const;

type Story = { title: string; url: string; published: string; source: string; category: string; region: string; state?: string; summary: string };
type FeedJob = { query: string; category: string; region: string; gl: string; ceid: string; hl?: string; state?: string };
type FeedResult = { stories: Story[]; ok: boolean };

const CACHE_TTL_MS = 3 * 60 * 1000;
const CONCURRENCY = 10;
let cache: { expiresAt: number; payload: ReturnType<typeof buildPayload> } | null = null;

function clean(value: string) {
  return value
    .replace(/<!\[CDATA\[|\]\]>/g, "")
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();
}

function tag(xml: string, name: string) {
  const match = xml.match(new RegExp("<" + name + "[^>]*>([\\s\\S]*?)</" + name + ">", "i"));
  return match ? clean(match[1]) : "";
}

async function fetchFeed(job: FeedJob): Promise<FeedResult> {
  try {
    const url = "https://news.google.com/rss/search?q=" + encodeURIComponent(job.query) + "&hl=" + (job.hl || "en") + "&gl=" + job.gl + "&ceid=" + job.ceid;
    const response = await fetch(url, {
      headers: { "User-Agent": "NarrativeRadar/1.0 (global news discovery)" },
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) return { stories: [], ok: false };
    const xml = await response.text();
    const stories = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].slice(0, 5).map((match) => {
      const item = match[1];
      const title = tag(item, "title");
      const link = tag(item, "link");
      const pub = tag(item, "pubDate");
      const source = tag(item, "source");
      const date = pub ? new Date(pub) : null;
      return {
        title, url: link,
        published: date && !Number.isNaN(date.getTime()) ? date.toISOString() : "",
        source: source || "Google News",
        category: job.category, region: job.region, state: job.state,
        summary: "Open the original coverage to review the reporting, local context and subsequent developments.",
      };
    }).filter((story) => story.title && story.url);
    return { stories, ok: true };
  } catch {
    return { stories: [], ok: false };
  }
}

async function runLimited(jobs: FeedJob[], limit: number) {
  const output: FeedResult[] = new Array(jobs.length);
  let cursor = 0;
  async function worker() {
    while (true) {
      const index = cursor++;
      if (index >= jobs.length) return;
      output[index] = await fetchFeed(jobs[index]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, jobs.length) }, () => worker()));
  return output;
}

function buildPayload(results: FeedResult[]) {
  const unique = new Map<string, Story>();
  for (const story of results.flatMap((result) => result.stories)) {
    const key = story.title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const existing = unique.get(key);
    if (!existing || (story.state && !existing.state)) unique.set(key, story);
  }
  const stories = [...unique.values()]
    .sort((a, b) => Date.parse(b.published || "") - Date.parse(a.published || ""))
    .slice(0, 350)
    .map((story) => ({
      ...story,
      published: story.published
        ? new Date(story.published).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })
        : "Recently",
    }));
  const stateCounts = Object.fromEntries(states.map((state) => [state, stories.filter((story) => story.state === state).length]));
  const successful = results.filter((result) => result.ok).length;
  return {
    stories,
    updatedAt: new Date().toISOString(),
    source: "Google News RSS",
    coverage: {
      globalTopics: topics.length, regions: regions.length, usStates: states.length, stateCounts,
      feedsAttempted: results.length, feedsSuccessful: successful, feedsFailed: results.length - successful,
      successRate: results.length ? Math.round((successful / results.length) * 100) : 0,
    },
  };
}

export async function GET() {
  if (cache && cache.expiresAt > Date.now()) {
    return NextResponse.json(
      { ...cache.payload, cache: { hit: true, ttlSeconds: Math.ceil((cache.expiresAt - Date.now()) / 1000) } },
      { headers: { "Cache-Control": "private, max-age=30, stale-while-revalidate=60" } },
    );
  }
  const jobs: FeedJob[] = [
    ...topics.map(([category, query]) => ({ query, category, region: "Worldwide", gl: "US", ceid: "US:en" })),
    ...regions.map(([region, gl, ceid, query]) => ({ query, category: "Global events", region, gl, ceid })),
    { query: "site:catmocha.jp/information/ OR site:catmocha.jp/news", category: "Brand & Fandom", region: "Japan", gl: "JP", ceid: "JP:ja", hl: "ja" },
    { query: "site:prtimes.jp (人気投票 OR 総選挙 OR コラボ OR 限定グッズ OR キャラクター)", category: "Brand & Fandom", region: "Japan", gl: "JP", ceid: "JP:ja", hl: "ja" },
    { query: "site:atpress.ne.jp (人気投票 OR コラボ OR 限定商品 OR キャラクター)", category: "Brand & Fandom", region: "Japan", gl: "JP", ceid: "JP:ja", hl: "ja" },
    { query: "site:prwire.jp (人気投票 OR 総選挙 OR コラボ OR 限定グッズ)", category: "Brand & Fandom", region: "Japan", gl: "JP", ceid: "JP:ja", hl: "ja" },
    { query: "brand official news fan vote mascot ranking merchandise collaboration pop-up campaign", category: "Brand & Fandom", region: "Worldwide", gl: "US", ceid: "US:en" },
    ...states.map((state) => ({
      query: '"' + state + '" local news OR ' + state + ' community news',
      category: "US Local", region: "United States", gl: "US", ceid: "US:en", state,
    })),
  ];
  const payload = buildPayload(await runLimited(jobs, CONCURRENCY));
  cache = { payload, expiresAt: Date.now() + CACHE_TTL_MS };
  return NextResponse.json(
    { ...payload, cache: { hit: false, ttlSeconds: CACHE_TTL_MS / 1000 } },
    { headers: { "Cache-Control": "private, max-age=30, stale-while-revalidate=60" } },
  );
}
