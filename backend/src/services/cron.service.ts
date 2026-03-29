import { CronJob } from "cron";
import prisma from "../prisma/client";
import { addBulkRefreshJobs } from "./queue.service";

const INTERVAL_HOURS = parseInt(process.env.SCRAPE_INTERVAL_HOURS || "6", 10);

export function startScrapeCron() {
  const cronExpression = `0 */${INTERVAL_HOURS} * * *`;

  const job = new CronJob(cronExpression, async () => {
    console.log(`[Cron] Starting bulk refresh at ${new Date().toISOString()}`);
    try {
      const videos = await prisma.video.findMany({
        where: { status: { in: ["ACTIVE", "PENDING"] } },
        select: { id: true, tiktokUrl: true },
      });
      const count = await addBulkRefreshJobs(videos);
      console.log(`[Cron] Queued ${count} refresh jobs`);
    } catch (error) {
      console.error("[Cron] Failed to queue refresh jobs:", error);
    }
  });

  job.start();
  console.log(`⏰ Scrape cron started (every ${INTERVAL_HOURS}h)`);
  return job;
}
