import { Router, Request, Response, NextFunction } from "express";
import prisma from "../prisma/client";
import { authenticate, requireRole } from "../middleware/auth";

const router = Router();

// ─── GET /api/admin/dashboard ───────────────────────────
router.get(
  "/dashboard",
  authenticate,
  requireRole("ADMIN"),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const [
        totalCampaigns,
        activeCampaigns,
        totalPromoters,
        totalVideos,
        videoStats,
        paymentStats,
      ] = await Promise.all([
        prisma.campaign.count(),
        prisma.campaign.count({ where: { status: "ACTIVE" } }),
        prisma.user.count({ where: { role: "PROMOTER" } }),
        prisma.video.count(),
        prisma.video.aggregate({
          where: { status: "ACTIVE" },
          _sum: { views: true, likes: true, shares: true },
        }),
        prisma.payment.aggregate({
          _sum: { amount: true },
          _count: true,
        }),
      ]);

      // Recent videos
      const recentVideos = await prisma.video.findMany({
        take: 10,
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { displayName: true } },
          campaign: { select: { name: true } },
        },
      });

      // Top promoters by total views
      const topPromoters = await prisma.video.groupBy({
        by: ["userId"],
        where: { status: "ACTIVE" },
        _sum: { views: true },
        _count: true,
        orderBy: { _sum: { views: "desc" } },
        take: 10,
      });

      // Enrich with user names
      const enrichedPromoters = await Promise.all(
        topPromoters.map(async (p) => {
          const user = await prisma.user.findUnique({
            where: { id: p.userId },
            select: { displayName: true, email: true },
          });
          return {
            userId: p.userId,
            displayName: user?.displayName,
            email: user?.email,
            totalViews: p._sum.views || 0,
            videoCount: p._count,
          };
        })
      );

      res.json({
        overview: {
          totalCampaigns,
          activeCampaigns,
          totalPromoters,
          totalVideos,
          totalViews: videoStats._sum.views || 0,
          totalLikes: videoStats._sum.likes || 0,
          totalShares: videoStats._sum.shares || 0,
          totalPayments: paymentStats._sum.amount || 0,
          paymentCount: paymentStats._count,
        },
        recentVideos,
        topPromoters: enrichedPromoters,
      });
    } catch (err) {
      next(err);
    }
  }
);

// ─── GET /api/admin/promoters ───────────────────────────
router.get(
  "/promoters",
  authenticate,
  requireRole("ADMIN"),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const promoters = await prisma.user.findMany({
        where: { role: "PROMOTER" },
        select: {
          id: true,
          email: true,
          displayName: true,
          paymentInfo: true,
          createdAt: true,
          _count: { select: { videos: true, payments: true, campaignMemberships: true } },
        },
        orderBy: { createdAt: "desc" },
      });

      res.json(promoters);
    } catch (err) {
      next(err);
    }
  }
);

export default router;
