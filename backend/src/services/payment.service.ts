import prisma from "../prisma/client";
import { RateType, PaymentStatus } from "@prisma/client";

interface PaymentCalculation {
  userId: string;
  campaignId: string;
  amount: number;
  videoCount: number;
  totalViews: number;
}

/**
 * Calculate payments for all promoters in a campaign for a given period.
 * - CPM: (total views / 1000) * rateAmount
 * - PER_VIDEO: number of active videos * rateAmount
 */
export async function calculateCampaignPayments(
  campaignId: string,
  periodStart: Date,
  periodEnd: Date
): Promise<PaymentCalculation[]> {
  // Get all members of this campaign with their rates
  const members = await prisma.campaignMember.findMany({
    where: { campaignId },
    include: { user: true },
  });

  const calculations: PaymentCalculation[] = [];

  for (const member of members) {
    // Get all active videos for this promoter in this campaign within the period
    const videos = await prisma.video.findMany({
      where: {
        campaignId,
        userId: member.userId,
        status: "ACTIVE",
        createdAt: {
          gte: periodStart,
          lte: periodEnd,
        },
      },
    });

    if (videos.length === 0) continue;

    const totalViews = videos.reduce((sum, v) => sum + v.views, 0);
    let amount = 0;

    if (member.rateType === RateType.CPM) {
      amount = (totalViews / 1000) * member.rateAmount;
    } else if (member.rateType === RateType.PER_VIDEO) {
      amount = videos.length * member.rateAmount;
    }

    // Round to 2 decimal places
    amount = Math.round(amount * 100) / 100;

    if (amount > 0) {
      calculations.push({
        userId: member.userId,
        campaignId,
        amount,
        videoCount: videos.length,
        totalViews,
      });
    }
  }

  return calculations;
}

/**
 * Create payment records from calculations
 */
export async function createPaymentRecords(
  calculations: PaymentCalculation[],
  periodStart: Date,
  periodEnd: Date
) {
  const payments = await prisma.$transaction(
    calculations.map((calc) =>
      prisma.payment.create({
        data: {
          userId: calc.userId,
          campaignId: calc.campaignId,
          amount: calc.amount,
          videoCount: calc.videoCount,
          totalViews: calc.totalViews,
          periodStart,
          periodEnd,
          status: PaymentStatus.PENDING,
        },
        include: {
          user: { select: { displayName: true, email: true } },
          campaign: { select: { name: true } },
        },
      })
    )
  );

  return payments;
}
