import { useAuth } from "../hooks/useAuth";
import { useAsync } from "../hooks/useAsync";
import {
  admin,
  videos as videosApi,
  payments as paymentsApi,
  campaigns as campaignsApi,
  type DashboardData,
  type Video,
  type PaymentSummary,
  type Campaign,
} from "../api/client";
import { formatNumber, formatCurrency, timeAgo, statusColor } from "../lib/utils";
import StatCard from "../components/StatCard";
import { Spinner, PageError } from "../components/Feedback";
import { Eye, Heart, Share2, Wallet, PlayCircle, Megaphone, Users, TrendingUp } from "lucide-react";

function AdminDashboard() {
  const { data, loading, error, refetch } = useAsync<DashboardData>(() => admin.dashboard(), []);

  if (loading) return <Spinner />;
  if (error) return <PageError message={error} onRetry={refetch} />;
  if (!data) return null;

  const o = data.overview;

  return (
    <div className="space-y-8 animate-fade-up">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-sm text-white/40 mt-1">Overview of your label's promotion activity</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Views" value={formatNumber(o.totalViews)} icon={<Eye size={18} />} />
        <StatCard label="Total Likes" value={formatNumber(o.totalLikes)} icon={<Heart size={18} />} />
        <StatCard label="Videos" value={o.totalVideos} icon={<PlayCircle size={18} />} />
        <StatCard label="Total Paid" value={formatCurrency(o.totalPayments)} icon={<Wallet size={18} />} />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Active Campaigns" value={o.activeCampaigns} icon={<Megaphone size={18} />} />
        <StatCard label="Total Campaigns" value={o.totalCampaigns} />
        <StatCard label="Promoters" value={o.totalPromoters} icon={<Users size={18} />} />
        <StatCard label="Total Shares" value={formatNumber(o.totalShares)} icon={<Share2 size={18} />} />
      </div>

      {/* Two columns */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Top Promoters */}
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-white/70 mb-4 flex items-center gap-2">
            <TrendingUp size={16} className="text-accent-lime" />
            Top Promoters
          </h2>
          <div className="space-y-3">
            {data.topPromoters.map((p, i) => (
              <div key={p.userId} className="flex items-center gap-3">
                <span className="w-6 text-xs font-mono text-white/30 text-right">{i + 1}.</span>
                <div className="w-7 h-7 rounded-full bg-brand-600/20 flex items-center justify-center text-[11px] font-bold text-brand-300">
                  {p.displayName?.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{p.displayName}</div>
                  <div className="text-[11px] text-white/30">{p.videoCount} videos</div>
                </div>
                <div className="text-sm font-mono font-semibold text-accent-lime">
                  {formatNumber(p.totalViews)}
                </div>
              </div>
            ))}
            {data.topPromoters.length === 0 && (
              <p className="text-xs text-white/30">No data yet</p>
            )}
          </div>
        </div>

        {/* Recent Videos */}
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-white/70 mb-4 flex items-center gap-2">
            <PlayCircle size={16} className="text-accent-violet" />
            Recent Videos
          </h2>
          <div className="space-y-3">
            {data.recentVideos.slice(0, 8).map((v) => (
              <div key={v.id} className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="text-sm truncate">
                    <span className="text-white/60">{v.user?.displayName}</span>
                    <span className="text-white/20 mx-1.5">·</span>
                    <span className="text-white/40">{v.campaign?.name}</span>
                  </div>
                  <div className="text-[11px] text-white/25">{timeAgo(v.createdAt)}</div>
                </div>
                <span className={statusColor(v.status)}>{v.status}</span>
                <span className="text-xs font-mono text-white/50">{formatNumber(v.views)}</span>
              </div>
            ))}
            {data.recentVideos.length === 0 && (
              <p className="text-xs text-white/30">No videos yet</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function PromoterDashboard() {
  const { data: vids, loading: l1 } = useAsync<Video[]>(() => videosApi.list(), []);
  const { data: summary, loading: l2 } = useAsync<PaymentSummary>(() => paymentsApi.summary(), []);
  const { data: camps, loading: l3 } = useAsync<Campaign[]>(() => campaignsApi.list(), []);

  if (l1 || l2 || l3) return <Spinner />;

  const totalViews = vids?.reduce((s, v) => s + v.views, 0) || 0;
  const totalLikes = vids?.reduce((s, v) => s + v.likes, 0) || 0;
  const activeVideos = vids?.filter((v) => v.status === "ACTIVE").length || 0;

  return (
    <div className="space-y-8 animate-fade-up">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Your Dashboard</h1>
        <p className="text-sm text-white/40 mt-1">Track your edits performance and earnings</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Your Views" value={formatNumber(totalViews)} icon={<Eye size={18} />} />
        <StatCard label="Your Likes" value={formatNumber(totalLikes)} icon={<Heart size={18} />} />
        <StatCard label="Active Videos" value={activeVideos} icon={<PlayCircle size={18} />} />
        <StatCard label="Total Earned" value={formatCurrency(summary?.paid.amount || 0)} icon={<Wallet size={18} />} />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <StatCard label="Pending Payout" value={formatCurrency(summary?.pending.amount || 0)} />
        <StatCard label="Approved" value={formatCurrency(summary?.approved.amount || 0)} />
        <StatCard label="Campaigns" value={camps?.length || 0} icon={<Megaphone size={18} />} />
      </div>

      {/* Recent videos */}
      <div className="card p-5">
        <h2 className="text-sm font-semibold text-white/70 mb-4">Your Latest Videos</h2>
        <div className="space-y-3">
          {vids?.slice(0, 10).map((v) => (
            <div key={v.id} className="flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <div className="text-sm truncate text-white/70">{v.campaign?.name || "—"}</div>
                <a
                  href={v.tiktokUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] text-brand-400 hover:underline truncate block"
                >
                  {v.tiktokUrl}
                </a>
              </div>
              <span className={statusColor(v.status)}>{v.status}</span>
              <div className="text-right min-w-[60px]">
                <div className="text-sm font-mono font-semibold">{formatNumber(v.views)}</div>
                <div className="text-[10px] text-white/30">views</div>
              </div>
            </div>
          ))}
          {(!vids || vids.length === 0) && (
            <p className="text-xs text-white/30">Submit your first video to get started</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  return user?.role === "ADMIN" ? <AdminDashboard /> : <PromoterDashboard />;
}
