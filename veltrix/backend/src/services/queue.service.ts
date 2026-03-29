import { Queue } from "bullmq";
import { createRedisConnection } from "../utils/redis";

const connection = createRedisConnection();

/**
 * Queue for scraping TikTok video stats.
 * Job data: { videoId: string (our DB id), tiktokUrl: string }
 */
export const scrapeQueue = new Queue("tiktok-scrape", {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 5000 },
    removeOnComplete: { count: 1000 },
    removeOnFail: { count: 5000 },
  },
});

/**
 * Add a single video scrape job
 */
export async function addScrapeJob(videoDbId: string, tiktokUrl: string) {
  await scrapeQueue.add(
    "scrape-video",
    { videoId: videoDbId, tiktokUrl },
    { jobId: `scrape-${videoDbId}-${Date.now()}` }
  );
}

/**
 * Add bulk refresh jobs for all active videos
 */
export async function addBulkRefreshJobs(
  videos: Array<{ id: string; tiktokUrl: string }>
) {
  const jobs = videos.map((v) => ({
    name: "scrape-video",
    data: { videoId: v.id, tiktokUrl: v.tiktokUrl },
    opts: { jobId: `refresh-${v.id}-${Date.now()}` },
  }));

  if (jobs.length > 0) {
    await scrapeQueue.addBulk(jobs);
  }

  return jobs.length;
}
