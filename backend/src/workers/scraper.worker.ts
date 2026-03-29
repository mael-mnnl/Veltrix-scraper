import "dotenv/config";
import { Worker, Job } from "bullmq";
import { createRedisConnection } from "../utils/redis";
import { scrapeVideoStats } from "../services/tiktok.service";
import prisma from "../prisma/client";

interface ScrapeJobData {
  videoId: string;
  tiktokUrl: string;
}

const worker = new Worker<ScrapeJobData>(
  "tiktok-scrape",
  async (job: Job<ScrapeJobData>) => {
    const { videoId, tiktokUrl } = job.data;
    console.log(`[Worker] Scraping video ${videoId}: ${tiktokUrl}`);

    try {
      const stats = await scrapeVideoStats(tiktokUrl);

      await prisma.video.update({
        where: { id: videoId },
        data: {
          tiktokVideoId: stats.videoId,
          views: stats.views,
          likes: stats.likes,
          shares: stats.shares,
          comments: stats.comments,
          publishedAt: stats.publishedAt,
          lastScrapedAt: new Date(),
          status: "ACTIVE",
          scrapeError: null,
        },
      });

      console.log(
        `[Worker] ✅ Video ${videoId} updated: ${stats.views} views, ${stats.likes} likes`
      );

      return stats;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown scrape error";
      console.error(`[Worker] ❌ Video ${videoId} failed: ${message}`);

      // Update the video with error status
      await prisma.video.update({
        where: { id: videoId },
        data: {
          status: "ERROR",
          scrapeError: message,
          lastScrapedAt: new Date(),
        },
      });

      throw error; // Re-throw so BullMQ retries
    }
  },
  {
    connection: createRedisConnection(),
    concurrency: 5, // Process 5 videos in parallel
    limiter: {
      max: 30,       // Max 30 jobs
      duration: 60000, // per minute — respects RapidAPI rate limits
    },
  }
);

worker.on("completed", (job) => {
  console.log(`[Worker] Job ${job.id} completed`);
});

worker.on("failed", (job, err) => {
  console.error(`[Worker] Job ${job?.id} failed after ${job?.attemptsMade} attempts:`, err.message);
});

worker.on("ready", () => {
  console.log("🔧 Scraper worker ready and listening for jobs...");
});

// Graceful shutdown
process.on("SIGTERM", async () => {
  console.log("[Worker] Shutting down...");
  await worker.close();
  await prisma.$disconnect();
  process.exit(0);
});

process.on("SIGINT", async () => {
  console.log("[Worker] Shutting down...");
  await worker.close();
  await prisma.$disconnect();
  process.exit(0);
});
