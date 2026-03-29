import { Router, Request, Response, NextFunction } from "express";
import prisma from "../prisma/client";
import { authenticate, requireRole } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { SubmitVideoSchema } from "../types/schemas";
import { addScrapeJob, addBulkRefreshJobs } from "../services/queue.service";
import { ApiError } from "../utils/errors";

const router = Router();

// ─── GET /api/videos ────────────────────────────────────
// Promoter: their own videos. Admin: all videos (with optional filters).
router.get(
  "/",
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { campaignId, status, userId } = req.query;

      const where: any = {};
      if (req.userRole === "PROMOTER") {
        where.userId = req.userId;
      } else if (userId) {
        where.userId = userId as string;
      }
      if (campaignId) where.campaignId = campaignId as string;
      if (status) where.status = status as string;

      const videos = await prisma.video.findMany({
        where,
        include: {
          user: { select: { id: true, displayName: true } },
          campaign: { select: { id: true, name: true, artistName: true, trackName: true } },
        },
        orderBy: { createdAt: "desc" },
      });

      res.json(videos);
    } catch (err) {
      next(err);
    }
  }
);

// ─── POST /api/videos — submit a new TikTok video ──────
router.post(
  "/",
  authenticate,
  validate(SubmitVideoSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { tiktokUrl, campaignId } = req.body;

      // Check the campaign exists
      const campaign = await prisma.campaign.findUnique({ where: { id: campaignId } });
      if (!campaign) throw ApiError.notFound("Campaign not found");
      if (campaign.status !== "ACTIVE") {
        throw ApiError.badRequest("Campaign is not active");
      }

      // Promoters must be a member of the campaign
      if (req.userRole === "PROMOTER") {
        const membership = await prisma.campaignMember.findUnique({
          where: { campaignId_userId: { campaignId, userId: req.userId! } },
        });
        if (!membership) throw ApiError.forbidden("You are not a member of this campaign");
      }

      // Check for duplicate URL in this campaign
      const duplicate = await prisma.video.findFirst({
        where: { tiktokUrl, campaignId },
      });
      if (duplicate) throw ApiError.badRequest("This video has already been submitted for this campaign");

      // Create video record
      const video = await prisma.video.create({
        data: {
          tiktokUrl,
          campaignId,
          userId: req.userId!,
          status: "PENDING",
        },
        include: {
          campaign: { select: { name: true } },
        },
      });

      // Queue scraping job
      await addScrapeJob(video.id, tiktokUrl);

      res.status(201).json(video);
    } catch (err) {
      next(err);
    }
  }
);

// ─── GET /api/videos/:id ───────────────────────────────
router.get(
  "/:id",
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const video = await prisma.video.findUnique({
        where: { id: req.params.id },
        include: {
          user: { select: { id: true, displayName: true } },
          campaign: { select: { id: true, name: true, artistName: true, trackName: true } },
        },
      });

      if (!video) throw ApiError.notFound("Video not found");
      if (req.userRole === "PROMOTER" && video.userId !== req.userId) {
        throw ApiError.forbidden();
      }

      res.json(video);
    } catch (err) {
      next(err);
    }
  }
);

// ─── PATCH /api/videos/:id/status (admin only) ─────────
router.patch(
  "/:id/status",
  authenticate,
  requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { status } = req.body;
      if (!["PENDING", "ACTIVE", "REJECTED", "ERROR"].includes(status)) {
        throw ApiError.badRequest("Invalid status");
      }

      const video = await prisma.video.update({
        where: { id: req.params.id },
        data: { status },
      });

      res.json(video);
    } catch (err) {
      next(err);
    }
  }
);

// ─── POST /api/videos/:id/refresh — re-scrape a single video
router.post(
  "/:id/refresh",
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const video = await prisma.video.findUnique({ where: { id: req.params.id } });
      if (!video) throw ApiError.notFound("Video not found");
      if (req.userRole === "PROMOTER" && video.userId !== req.userId) {
        throw ApiError.forbidden();
      }

      await addScrapeJob(video.id, video.tiktokUrl);
      res.json({ message: "Refresh job queued" });
    } catch (err) {
      next(err);
    }
  }
);

// ─── POST /api/videos/refresh-all (admin only) ─────────
router.post(
  "/refresh-all",
  authenticate,
  requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const videos = await prisma.video.findMany({
        where: { status: { in: ["ACTIVE", "PENDING"] } },
        select: { id: true, tiktokUrl: true },
      });

      const count = await addBulkRefreshJobs(videos);
      res.json({ message: `${count} refresh jobs queued` });
    } catch (err) {
      next(err);
    }
  }
);

// ─── DELETE /api/videos/:id (admin only) ────────────────
router.delete(
  "/:id",
  authenticate,
  requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await prisma.video.delete({ where: { id: req.params.id } });
      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
