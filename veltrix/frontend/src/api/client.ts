const BASE = "/api";

function getToken(): string | null {
  return localStorage.getItem("veltrix_token");
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers as Record<string, string> || {}),
  };

  const res = await fetch(`${BASE}${path}`, { ...options, headers });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new ApiError(res.status, body.error || "Request failed", body.details);
  }

  return res.json();
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown
  ) {
    super(message);
  }
}

// ─── Types ──────────────────────────────────────────────
export interface User {
  id: string;
  email: string;
  displayName: string;
  role: "ADMIN" | "PROMOTER";
  paymentInfo?: string | null;
  createdAt?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Campaign {
  id: string;
  name: string;
  artistName: string;
  trackName: string;
  trackUrl?: string | null;
  coverUrl?: string | null;
  status: "DRAFT" | "ACTIVE" | "PAUSED" | "COMPLETED";
  budget?: number | null;
  startDate?: string | null;
  endDate?: string | null;
  createdAt: string;
  members?: CampaignMember[];
  videos?: Video[];
  stats?: { totalViews: number; totalLikes: number; totalShares: number };
  _count?: { videos: number; members: number; payments: number };
}

export interface CampaignMember {
  id: string;
  campaignId: string;
  userId: string;
  rateType: "CPM" | "PER_VIDEO";
  rateAmount: number;
  user?: { id: string; displayName: string; email: string; paymentInfo?: string };
}

export interface Video {
  id: string;
  tiktokUrl: string;
  tiktokVideoId?: string | null;
  userId: string;
  campaignId: string;
  views: number;
  likes: number;
  shares: number;
  comments: number;
  publishedAt?: string | null;
  status: "PENDING" | "ACTIVE" | "REJECTED" | "ERROR";
  lastScrapedAt?: string | null;
  scrapeError?: string | null;
  createdAt: string;
  user?: { id: string; displayName: string };
  campaign?: { id: string; name: string; artistName: string; trackName: string };
}

export interface Payment {
  id: string;
  userId: string;
  campaignId: string;
  amount: number;
  status: "PENDING" | "APPROVED" | "PAID";
  periodStart: string;
  periodEnd: string;
  videoCount: number;
  totalViews: number;
  notes?: string | null;
  calculatedAt: string;
  paidAt?: string | null;
  user?: { id: string; displayName: string; email: string };
  campaign?: { id: string; name: string; artistName: string };
}

export interface PaymentSummary {
  pending: { amount: number; count: number };
  approved: { amount: number; count: number };
  paid: { amount: number; count: number };
  total: number;
}

export interface DashboardData {
  overview: {
    totalCampaigns: number;
    activeCampaigns: number;
    totalPromoters: number;
    totalVideos: number;
    totalViews: number;
    totalLikes: number;
    totalShares: number;
    totalPayments: number;
    paymentCount: number;
  };
  recentVideos: Video[];
  topPromoters: Array<{
    userId: string;
    displayName: string;
    email: string;
    totalViews: number;
    videoCount: number;
  }>;
}

export interface Promoter {
  id: string;
  email: string;
  displayName: string;
  paymentInfo?: string | null;
  createdAt: string;
  _count: { videos: number; payments: number; campaignMemberships: number };
}

// ─── Auth ───────────────────────────────────────────────
export const auth = {
  login: (email: string, password: string) =>
    request<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  register: (data: { email: string; password: string; displayName: string; paymentInfo?: string }) =>
    request<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  me: () => request<User>("/auth/me"),

  updateProfile: (data: { displayName?: string; paymentInfo?: string }) =>
    request<User>("/auth/me", { method: "PATCH", body: JSON.stringify(data) }),
};

// ─── Campaigns ──────────────────────────────────────────
export const campaigns = {
  list: () => request<Campaign[]>("/campaigns"),

  get: (id: string) => request<Campaign>(`/campaigns/${id}`),

  create: (data: Partial<Campaign>) =>
    request<Campaign>("/campaigns", { method: "POST", body: JSON.stringify(data) }),

  update: (id: string, data: Partial<Campaign>) =>
    request<Campaign>(`/campaigns/${id}`, { method: "PATCH", body: JSON.stringify(data) }),

  delete: (id: string) =>
    request<{ success: boolean }>(`/campaigns/${id}`, { method: "DELETE" }),

  addMember: (campaignId: string, data: { userId: string; rateType: string; rateAmount: number }) =>
    request<CampaignMember>(`/campaigns/${campaignId}/members`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  removeMember: (campaignId: string, memberId: string) =>
    request<{ success: boolean }>(`/campaigns/${campaignId}/members/${memberId}`, {
      method: "DELETE",
    }),

  updateMemberRate: (campaignId: string, memberId: string, data: { rateType?: string; rateAmount?: number }) =>
    request<CampaignMember>(`/campaigns/${campaignId}/members/${memberId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
};

// ─── Videos ─────────────────────────────────────────────
export const videos = {
  list: (params?: { campaignId?: string; status?: string; userId?: string }) => {
    const qs = params
      ? "?" + new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]).toString()
      : "";
    return request<Video[]>(`/videos${qs}`);
  },

  get: (id: string) => request<Video>(`/videos/${id}`),

  submit: (tiktokUrl: string, campaignId: string) =>
    request<Video>("/videos", { method: "POST", body: JSON.stringify({ tiktokUrl, campaignId }) }),

  refresh: (id: string) =>
    request<{ message: string }>(`/videos/${id}/refresh`, { method: "POST" }),

  refreshAll: () =>
    request<{ message: string }>("/videos/refresh-all", { method: "POST" }),

  updateStatus: (id: string, status: string) =>
    request<Video>(`/videos/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),

  delete: (id: string) =>
    request<{ success: boolean }>(`/videos/${id}`, { method: "DELETE" }),
};

// ─── Payments ───────────────────────────────────────────
export const payments = {
  list: (params?: { campaignId?: string; status?: string }) => {
    const qs = params
      ? "?" + new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]).toString()
      : "";
    return request<Payment[]>(`/payments${qs}`);
  },

  summary: () => request<PaymentSummary>("/payments/summary"),

  calculate: (campaignId: string, periodStart: string, periodEnd: string) =>
    request<{ message: string; payments: Payment[] }>("/payments/calculate", {
      method: "POST",
      body: JSON.stringify({ campaignId, periodStart, periodEnd }),
    }),

  updateStatus: (id: string, status: string) =>
    request<Payment>(`/payments/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),

  bulkApprove: (paymentIds: string[]) =>
    request<{ updated: number }>("/payments/bulk-approve", {
      method: "POST",
      body: JSON.stringify({ paymentIds }),
    }),

  bulkPaid: (paymentIds: string[]) =>
    request<{ updated: number }>("/payments/bulk-paid", {
      method: "POST",
      body: JSON.stringify({ paymentIds }),
    }),
};

// ─── Admin ──────────────────────────────────────────────
export const admin = {
  dashboard: () => request<DashboardData>("/admin/dashboard"),
  promoters: () => request<Promoter[]>("/admin/promoters"),
};
