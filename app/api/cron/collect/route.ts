import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

type FeedStory = {
  title: string;
  url: string;
  published?: string;
  source?: string;
  category?: string;
  region?: string;
  state?: string;
  summary?: string;
};

function normalizeTitle(title: string) {
  return title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, " ").trim();
}

function publishedDate(value?: string) {
  if (!value || value === "Recently") return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

async function supabaseRequest(path: string, init: RequestInit, url: string, key: string) {
  const response = await fetch(url + "/rest/v1/" + path, {
    ...init,
    headers: {
      apikey: key,
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
    cache: "no-store",
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error("Supabase " + response.status + ": " + detail.slice(0, 500));
  }
  return response;
}

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== "Bearer " + secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json(
      { error: "Persistent collection is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY." },
      { status: 503 },
    );
  }

  const origin = process.env.NARRATIVE_RADAR_ORIGIN || (process.env.VERCEL_URL ? "https://" + process.env.VERCEL_URL : request.nextUrl.origin);
  const startedAt = new Date().toISOString();
  let attempted = 0;
  let successful = 0;
  let stored = 0;

  try {
    const feedResponse = await fetch(origin + "/api/feed", {
      headers: { "User-Agent": "NarrativeRadarCollector/1.0" },
      cache: "no-store",
      signal: AbortSignal.timeout(55000),
    });
    if (!feedResponse.ok) throw new Error("Feed endpoint returned " + feedResponse.status);
    const payload = await feedResponse.json();
    const stories = (payload.stories || []) as FeedStory[];
    attempted = payload.coverage?.feedsAttempted || 0;
    successful = payload.coverage?.feedsSuccessful || 0;

    for (const story of stories) {
      if (!story.title || !story.url) continue;
      const canonicalUrl = story.url;
      const publishedAt = publishedDate(story.published);
      const row = {
        canonical_url: canonicalUrl,
        title: story.title,
        normalized_title: normalizeTitle(story.title),
        summary: story.summary || null,
        category: story.category || null,
        region: story.region || null,
        state: story.state || null,
        published_at: publishedAt,
        last_seen_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const upsert = await supabaseRequest(
        "stories?on_conflict=canonical_url",
        { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=representation" }, body: JSON.stringify(row) },
        supabaseUrl, serviceKey,
      );
      const saved = await upsert.json();
      const storyId = saved?.[0]?.id;
      if (!storyId) continue;

      await supabaseRequest(
        "story_observations?on_conflict=story_id,source_url",
        {
          method: "POST",
          headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
          body: JSON.stringify({
            story_id: storyId,
            source_url: canonicalUrl,
            source_title: story.source || null,
            published_at: publishedAt,
            observed_at: new Date().toISOString(),
            raw_payload: story,
          }),
        },
        supabaseUrl, serviceKey,
      );
      stored++;
    }

    await supabaseRequest(
      "collection_runs",
      {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({
          collector_name: "google-news-rss",
          started_at: startedAt,
          completed_at: new Date().toISOString(),
          status: successful === attempted ? "success" : successful > 0 ? "partial" : "failed",
          attempted_count: attempted,
          successful_count: successful,
          stories_found: stored,
        }),
      },
      supabaseUrl, serviceKey,
    );

    return NextResponse.json({ ok: true, attempted, successful, storiesStored: stored });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown collection error";
    try {
      await supabaseRequest(
        "collection_runs",
        {
          method: "POST",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({
            collector_name: "google-news-rss",
            started_at: startedAt,
            completed_at: new Date().toISOString(),
            status: "failed",
            attempted_count: attempted,
            successful_count: successful,
            stories_found: stored,
            error_summary: message.slice(0, 1000),
          }),
        },
        supabaseUrl, serviceKey,
      );
    } catch {
      // Preserve the original collection failure.
    }
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
