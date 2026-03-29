import { Router, Request, Response, NextFunction } from "express";
import prisma from "../prisma/client";
import { authenticate, requireRole } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { CalculatePaymentsSchema, UpdatePaymentStatusSchema } from "../types/schemas";
import { calculateCampaignPayments, createPaymentRecords } from "../services/payment.service";
import { ApiError } from "../utils/errors";

const router = Router();

// ─── GET /api/payments ──────────────────────────────────
// Promoter: their own. Admin: all (with filters).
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

      const payments = await prisma.payment.findMany({
        where,
        include: {
          user: { select: { id: true, displayName: true, email: true } },
          campaign: { select: { id: true, name: true, artistName: true } },
        },
        orderBy: { createdAt: "desc" },
      });

      res.json(payments);
    } catch (err) {
      next(err);
    }
  }
);

// ─── GET /api/payments/summary ──────────────────────────
// Promoter: own summary. Admin: global summary.
router.get(
  "/summary",
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const where: any = {};
      if (req.userRole === "PROMOTER") where.userId = req.userId;

      const [pending, approved, paid] = await Promise.all([
        prisma.payment.aggregate({ where: { ...where, status: "PENDING" }, _sum: { amount: true }, _count: true }),
        prisma.payment.aggregate({ where: { ...where, status: "APPROVED" }, _sum: { amount: true }, _count: true }),
        prisma.payment.aggregate({ where: { ...where, status: "PAID" }, _sum: { amount: true }, _count: true }),
      ]);

      res.json({
        pending: { amount: pending._sum.amount || 0, count: pending._count },
        approved: { amount: approved._sum.amount || 0, count: approved._count },
        paid: { amount: paid._sum.amount || 0, count: paid._count },
        total: (pending._sum.amount || 0) + (approved._sum.amount || 0) + (paid._sum.amount || 0),
      });
    } catch (err) {
      next(err);
    }
  }
);

// ─── POST /api/payments/calculate (admin only) ──────────
// Calculate what's owed to each promoter for a campaign in a given period
router.post(
  "/calculate",
  authenticate,
  requireRole("ADMIN"),
  validate(CalculatePaymentsSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { campaignId, periodStart, periodEnd } = req.body;

      const campaign = await prisma.campaign.findUnique({ where: { id: campaignId } });
      if (!campaign) throw ApiError.notFound("Campaign not found");

      const calculations = await calculateCampaignPayments(
        campaignId,
        new Date(periodStart),
        new Date(periodEnd)
      );

      if (calculations.length === 0) {
        return res.json({ message: "No payments to calculate for this period", payments: [] });
      }

      const payments = await createPaymentRecords(
        calculations,
        new Date(periodStart),
        new Date(periodEnd)
      );

      res.status(201).json({ message: `${payments.length} payment(s) created`, payments });
    } catch (err) {
      next(err);
    }
  }
);

// ─── PATCH /api/payments/:id/status (admin only) ────────
router.patch(
  "/:id/status",
  authenticate,
  requireRole("ADMIN"),
  validate(UpdatePaymentStatusSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { status } = req.body;
      const data: any = { status };

      if (status === "PAID") {
        data.paidAt = new Date();
      }

      const payment = await prisma.payment.update({
        where: { id: req.params.id },
        data,
        include: {
          user: { select: { displayName: true, email: true } },
          campaign: { select: { name: true } },
        },
      });

      res.json(payment);
    } catch (err) {
      next(err);
    }
  }
);

// ─── POST /api/payments/bulk-approve (admin only) ──────
router.post(
  "/bulk-approve",
  authenticate,
  requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { paymentIds } = req.body;
      if (!Array.isArray(paymentIds) || paymentIds.length === 0) {
        throw ApiError.badRequest("paymentIds must be a non-empty array");
      }

      const result = await prisma.payment.updateMany({
        where: { id: { in: paymentIds }, status: "PENDING" },
        data: { status: "APPROVED" },
      });

      res.json({ updated: result.count });
    } catch (err) {
      next(err);
    }
  }
);

// ─── POST /api/payments/bulk-paid (admin only) ─────────
router.post(
  "/bulk-paid",
  authenticate,
  requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { paymentIds } = req.body;
      if (!Array.isArray(paymentIds) || paymentIds.length === 0) {
        throw ApiError.badRequest("paymentIds must be a non-empty array");
      }

      const result = await prisma.payment.updateMany({
        where: { id: { in: paymentIds }, status: "APPROVED" },
        data: { status: "PAID", paidAt: new Date() },
      });

      res.json({ updated: result.count });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
