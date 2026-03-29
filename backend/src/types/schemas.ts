import { z } from "zod";

// ─── Auth ───────────────────────────────────────────────
export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const RegisterSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  displayName: z.string().min(2).max(50),
  paymentInfo: z.string().optional(),
});

// ─── Campaign ───────────────────────────────────────────
export const CreateCampaignSchema = z.object({
  name: z.string().min(2).max(100),
  artistName: z.string().min(1).max(100),
  trackName: z.string().min(1).max(200),
  trackUrl: z.string().url().optional().or(z.literal("")),
  coverUrl: z.string().url().optional().or(z.literal("")),
  budget: z.number().positive().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

export const UpdateCampaignSchema = CreateCampaignSchema.partial().extend({
  status: z.enum(["DRAFT", "ACTIVE", "PAUSED", "COMPLETED"]).optional(),
});

// ─── Campaign Member ────────────────────────────────────
export const AddMemberSchema = z.object({
  userId: z.string().cuid(),
  rateType: z.enum(["CPM", "PER_VIDEO"]),
  rateAmount: z.number().positive(),
});

export const UpdateMemberRateSchema = z.object({
  rateType: z.enum(["CPM", "PER_VIDEO"]).optional(),
  rateAmount: z.number().positive().optional(),
});

// ─── Video ──────────────────────────────────────────────
const TIKTOK_URL_REGEX = /^https?:\/\/(www\.|vm\.|vt\.)?tiktok\.com\/.+/i;

export const SubmitVideoSchema = z.object({
  tiktokUrl: z.string().regex(TIKTOK_URL_REGEX, "Invalid TikTok URL"),
  campaignId: z.string().cuid(),
});

// ─── Payment ────────────────────────────────────────────
export const CalculatePaymentsSchema = z.object({
  campaignId: z.string().cuid(),
  periodStart: z.string().datetime(),
  periodEnd: z.string().datetime(),
});

export const UpdatePaymentStatusSchema = z.object({
  status: z.enum(["PENDING", "APPROVED", "PAID"]),
});

// ─── Utility types ──────────────────────────────────────
export type LoginInput = z.infer<typeof LoginSchema>;
export type RegisterInput = z.infer<typeof RegisterSchema>;
export type CreateCampaignInput = z.infer<typeof CreateCampaignSchema>;
export type SubmitVideoInput = z.infer<typeof SubmitVideoSchema>;
export type CalculatePaymentsInput = z.infer<typeof CalculatePaymentsSchema>;
