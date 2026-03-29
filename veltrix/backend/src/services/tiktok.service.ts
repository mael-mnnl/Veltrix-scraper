/**
 * TikTok Scraper Service
 *
 * Uses the "TikTok Scraper" API on RapidAPI (tiktok-scraper7.p.rapidapi.com)
 * to fetch video statistics from a TikTok URL.
 *
 * Endpoint used: GET /video/info
 * Docs: https://rapidapi.com/tikwm-tikwm-default/api/tiktok-scraper7
 */

export interface TikTokVideoStats {
  videoId: string;
  views: number;
  likes: number;
  shares: number;
  comments: number;
  publishedAt: Date | null;
  authorUsername: string | null;
  description: string | null;
}

const TIKAPI_KEY = process.env.TIKAPI_KEY || "";
const TIKAPI_HOST = process.env.TIKAPI_HOST || "tiktok-scraper7.p.rapidapi.com";

/**
 * Extract video ID from various TikTok URL formats:
 * - https://www.tiktok.com/@user/video/1234567890
 * - https://vm.tiktok.com/ZMxxxxxx/
 * - https://vt.tiktok.com/ZSxxxxxx/
 */
export function extractVideoId(url: string): string | null {
  // Direct video URL format
  const directMatch = url.match(/\/video\/(\d+)/);
  if (directMatch) return directMatch[1];

  // Short URL — we'll resolve it via the API
  return null;
}

/**
 * Fetch video stats from TikTok via RapidAPI
 */
export async function scrapeVideoStats(tiktokUrl: string): Promise<TikTokVideoStats> {
  if (!TIKAPI_KEY) {
    throw new Error("TIKAPI_KEY is not configured. Set it in your .env file.");
  }

  const url = `https://${TIKAPI_HOST}/video/info?url=${encodeURIComponent(tiktokUrl)}`;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      "x-rapidapi-key": TIKAPI_KEY,
      "x-rapidapi-host": TIKAPI_HOST,
    },
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`TikAPI request failed (${response.status}): ${body}`);
  }

  const json = await response.json();

  // The API returns data nested under `data`
  const data = json.data;
  if (!data) {
    throw new Error(`TikAPI returned no data for URL: ${tiktokUrl}`);
  }

  return {
    videoId: String(data.id),
    views: data.play_count ?? data.stats?.playCount ?? 0,
    likes: data.digg_count ?? data.stats?.diggCount ?? 0,
    shares: data.share_count ?? data.stats?.shareCount ?? 0,
    comments: data.comment_count ?? data.stats?.commentCount ?? 0,
    publishedAt: data.create_time ? new Date(data.create_time * 1000) : null,
    authorUsername: data.author?.unique_id ?? null,
    description: data.title ?? data.desc ?? null,
  };
}
