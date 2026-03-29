import { Router, Request, Response, NextFunction } from "express";
import prisma from "../prisma/client";
import { authenticate, requireRole } from "../middleware/auth";
import { validate } from "../middleware/validate";
import {
  CreateCampaignSchema,
  UpdateCampaignSchema,
  AddMemberSchema,
  UpdateMemberRateSchema,
} from "../types/schemas";
import { ApiError } from "../utils/errors";

const router = Router();

// ─── GET /api/campaigns ─────────────────────────────────
// Admin: all campaigns. Promoter: only campaigns they belong to.
router.get(
  "/",
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const where =
        req.userRole === "ADMIN"
          ? {}
          : { members: { some: { userId: req.userId } } };

      const campaigns = await prisma.campaign.findMany({
        where,
        include: {
          _count: { select: { videos: true, members: true } },
          members: {
            include: { user: { select: { id: true, displayName: true, email: true } } },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      // Attach aggregate stats
      const withStats = await Promise.all(
        campaigns.map(async (c) => {
          const agg = await prisma.video.aggregate({
            where: { campaignId: c.id, status: "ACTIVE" },
            _sum: { views: true, likes: true, shares: true },
          });
          return {
            ...c,
            stats: {
              totalViews: agg._sum.views || 0,
              totalLikes: agg._sum.likes || 0,
              totalShares: agg._sum.shares || 0,
            },
          };
        })
      );

      res.json(withStats);
    } catch (err) {
      next(err);
    }
  }
);

// ─── GET /api/campaigns/:id ─────────────────────────────
router.get(
  "/:id",
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const campaign = await prisma.campaign.findUnique({
        where: { id: req.params.id },
        include: {
          members: {
            include: { user: { select: { id: true, displayName: true, email: true, paymentInfo: true } } },
          },
          videos: {
            include: { user: { select: { id: true, displayName: true } } },
            orderBy: { views: "desc" },
          },
          _count: { select: { payments: true } },
        },
      });

      if (!campaign) throw ApiError.notFound("Campaign not found");

      // Promoters can only see campaigns they belong to
      if (req.userRole === "PROMOTER") {
        const isMember = campaign.members.some((m) => m.userId === req.userId);
        if (!isMember) throw ApiError.forbidden();
      }

      res.json(campaign);
    } catch (err) {
      next(err);
    }
  }
);

// ─── POST /api/campaigns (admin only) ───────────────────
router.post(
  "/",
  authenticate,
  requireRole("ADMIN"),
  validate(CreateCampaignSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const campaign = await prisma.campaign.create({ data: req.body });
      res.status(201).json(campaign);
    } catch (err) {
      next(err);
    }
  }
);

// ─── PATCH /api/campaigns/:id (admin only) ──────────────
router.patch(
  "/:id",
  authenticate,
  requireRole("ADMIN"),
  validate(UpdateCampaignSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const campaign = await prisma.campaign.update({
        where: { id: req.params.id },
        data: req.body,
      });
      res.json(campaign);
    } catch (err) {
      next(err);
    }
  }
);

// ─── DELETE /api/campaigns/:id (admin only) ─────────────
router.delete(
  "/:id",
  authenticate,
  requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await prisma.campaign.delete({ where: { id: req.params.id } });
      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  }
);

// ─── POST /api/campaigns/:id/members (admin only) ──────
router.post(
  "/:id/members",
  authenticate,
  requireRole("ADMIN"),
  validate(AddMemberSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId, rateType, rateAmount } = req.body;

      // Verify user exists and is a promoter
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user || user.role !== "PROMOTER") {
        throw ApiError.badRequest("User not found or is not a promoter");
      }

      const member = await prisma.campaignMember.create({
        data: {
          campaignId: req.params.id,
          userId,
          rateType,
          rateAmount,
        },
        include: { user: { select: { id: true, displayName: true, email: true } } },
      });

      res.status(201).json(member);
    } catch (err) {
      next(err);
    }
  }
);

// ─── PATCH /api/campaigns/:id/members/:memberId ────────
router.patch(
  "/:id/members/:memberId",
  authenticate,
  requireRole("ADMIN"),
  validate(UpdateMemberRateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const member = await prisma.campaignMember.update({
        where: { id: req.params.memberId },
        data: req.body,
        include: { user: { select: { id: true, displayName: true, email: true } } },
      });
      res.json(member);
    } catch (err) {
      next(err);
    }
  }
);

// ─── DELETE /api/campaigns/:id/members/:memberId ────────
router.delete(
  "/:id/members/:memberId",
  authenticate,
  requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await prisma.campaignMember.delete({ where: { id: req.params.memberId } });
      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
