import { NextResponse } from "next/server";
import { connection } from "next/server";
import { getDb } from "@/lib/db";
import type { CodeforcesCache } from "@/lib/types";

interface CfUserInfo {
  rating?: number;
  maxRating?: number;
  rank?: string;
}

interface CfRatingChange {
  oldRating: number;
  newRating: number;
}

interface CfSubmission {
  id: number;
  creationTimeSeconds: number;
  verdict?: string;
  problem: {
    contestId?: number;
    index?: string;
    name: string;
    rating?: number;
    tags?: string[];
  };
}

function rowToCache(row: Record<string, unknown>): CodeforcesCache {
  return {
    handle: String(row.handle),
    rating: Number(row.rating ?? 0),
    max_rating: Number(row.max_rating ?? 0),
    rank_name: String(row.rank_name ?? "unrated"),
    rating_delta: Number(row.rating_delta ?? 0),
    daily_solved_count: Number(row.daily_solved_count ?? 0),
    tag_breakdown: JSON.parse(String(row.tag_breakdown_json ?? "[]")),
    recent_submissions: JSON.parse(String(row.recent_submissions_json ?? "[]")),
    fetched_at: String(row.fetched_at),
  };
}

export async function GET(request: Request) {
  await connection();
  const db = getDb();
  const { searchParams } = new URL(request.url);
  const forceRefresh = searchParams.get("refresh") === "1";

  const handleRow = db
    .prepare("SELECT value FROM settings WHERE key = 'cf_handle'")
    .get() as { value: string } | undefined;
  const handle =
    searchParams.get("handle")?.trim() || handleRow?.value || "enigmadreamer";

  const cachedRow = db
    .prepare("SELECT * FROM cf_cache WHERE handle = ?")
    .get(handle) as Record<string, unknown> | undefined;

  if (cachedRow && !forceRefresh) {
    const ageMs = Date.now() - new Date(String(cachedRow.fetched_at)).getTime();
    if (ageMs < 15 * 60_000) {
      return NextResponse.json({
        source: "cache",
        data: rowToCache(cachedRow),
      });
    }
  }

  try {
    const [infoRes, ratingRes, statusRes] = await Promise.all([
      fetch(
        `https://codeforces.com/api/user.info?handles=${encodeURIComponent(handle)}`,
        { signal: AbortSignal.timeout(8000) }
      ),
      fetch(
        `https://codeforces.com/api/user.rating?handle=${encodeURIComponent(handle)}`,
        { signal: AbortSignal.timeout(8000) }
      ),
      fetch(
        `https://codeforces.com/api/user.status?handle=${encodeURIComponent(handle)}&from=1&count=100`,
        { signal: AbortSignal.timeout(8000) }
      ),
    ]);

    const infoJson = (await infoRes.json()) as {
      status: string;
      result?: CfUserInfo[];
    };
    if (infoJson.status !== "OK" || !infoJson.result?.[0]) {
      throw new Error(`Codeforces user.info failed for ${handle}`);
    }

    const user = infoJson.result[0];
    const ratingJson = (await ratingRes.json()) as {
      status: string;
      result?: CfRatingChange[];
    };
    const ratingHistory =
      ratingJson.status === "OK" && ratingJson.result ? ratingJson.result : [];
    const lastContest = ratingHistory[ratingHistory.length - 1];
    const ratingDelta = lastContest
      ? lastContest.newRating - lastContest.oldRating
      : 0;

    const statusJson = (await statusRes.json()) as {
      status: string;
      result?: CfSubmission[];
    };
    const submissions =
      statusJson.status === "OK" && statusJson.result ? statusJson.result : [];

    // Compute today's solved unique problems & tag breakdown
    const todayIso = new Date().toISOString().slice(0, 10);
    const solvedTodayKeys = new Set<string>();
    const solvedAllKeys = new Set<string>();
    const tagCounts = new Map<string, number>();

    for (const sub of submissions) {
      if (sub.verdict !== "OK") continue;
      const pKey = `${sub.problem.contestId ?? 0}-${sub.problem.index ?? sub.problem.name}`;
      const subDate = new Date(sub.creationTimeSeconds * 1000)
        .toISOString()
        .slice(0, 10);
      if (subDate === todayIso) {
        solvedTodayKeys.add(pKey);
      }
      if (!solvedAllKeys.has(pKey)) {
        solvedAllKeys.add(pKey);
        for (const tag of sub.problem.tags ?? []) {
          tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
        }
      }
    }

    const tagBreakdown = [...tagCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([tag, count]) => ({ tag, count }));

    const recentSubmissions = submissions.slice(0, 8).map((s) => ({
      id: s.id,
      name: s.problem.name,
      rating: s.problem.rating,
      verdict: s.verdict ?? "UNKNOWN",
      tags: s.problem.tags ?? [],
      creationTimeSeconds: s.creationTimeSeconds,
    }));

    const nowIso = new Date().toISOString();
    const rating = user.rating ?? 0;
    const maxRating = user.maxRating ?? 0;
    const rankName = user.rank ?? "unrated";

    db.prepare(`
      INSERT INTO cf_cache (
        handle, rating, max_rating, rank_name, rating_delta,
        daily_solved_count, tag_breakdown_json, recent_submissions_json, fetched_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(handle) DO UPDATE SET
        rating = excluded.rating,
        max_rating = excluded.max_rating,
        rank_name = excluded.rank_name,
        rating_delta = excluded.rating_delta,
        daily_solved_count = excluded.daily_solved_count,
        tag_breakdown_json = excluded.tag_breakdown_json,
        recent_submissions_json = excluded.recent_submissions_json,
        fetched_at = excluded.fetched_at
    `).run(
      handle,
      rating,
      maxRating,
      rankName,
      ratingDelta,
      solvedTodayKeys.size,
      JSON.stringify(tagBreakdown),
      JSON.stringify(recentSubmissions),
      nowIso
    );

    if (rating > 0) {
      db.prepare(
        "UPDATE quant_signals SET current_cf_rating = ?, updated_at = ? WHERE id = 1"
      ).run(rating, nowIso);
    }

    const data: CodeforcesCache = {
      handle,
      rating,
      max_rating: maxRating,
      rank_name: rankName,
      rating_delta: ratingDelta,
      daily_solved_count: solvedTodayKeys.size,
      tag_breakdown: tagBreakdown,
      recent_submissions: recentSubmissions,
      fetched_at: nowIso,
    };

    return NextResponse.json({ source: "live", data });
  } catch (err) {
    if (cachedRow) {
      return NextResponse.json({
        source: "stale_cache",
        warning: err instanceof Error ? err.message : "Codeforces API unavailable",
        data: rowToCache(cachedRow),
      });
    }
    return NextResponse.json(
      {
        source: "error",
        error: err instanceof Error ? err.message : "Failed to fetch Codeforces",
      },
      { status: 502 }
    );
  }
}
