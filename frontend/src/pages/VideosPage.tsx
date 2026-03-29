import { useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { useAsync } from "../hooks/useAsync";
import {
  videos as api,
  campaigns as campaignsApi,
  type Video,
  type Campaign,
} from "../api/client";
import { formatNumber, timeAgo, statusColor, formatDateTime } from "../lib/utils";
import { Spinner, EmptyState, PageError } from "../components/Feedback";
import Modal from "../components/Modal";
import {
  Plus,
  RefreshCw,
  ExternalLink,
  Eye,
  Heart,
  Share2,
  MessageCircle,
  PlayCircle,
  AlertCircle,
} from "lucide-react";

export default function VideosPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const [filterCampaign, setFilterCampaign] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [showSubmit, setShowSubmit] = useState(false);

  const { data: videos, loading, error, refetch } = useAsync<Video[]>(
    () => api.list({ campaignId: filterCampaign || undefined, status: filterStatus || undefined }),
    [filterCampaign, filterStatus]
  );
  const { data: campaigns } = useAsync<Campaign[]>(() => campaignsApi.list(), []);

  const handleRefreshAll = async () => {
    try {
      await api.refreshAll();
      setTimeout(refetch, 2000);
    } catch {}
  };

  const handleRefreshOne = async (id: string) => {
    try {
      await api.refresh(id);
      setTimeout(refetch, 2000);
    } catch {}
  };

  if (loading) return <Spinner />;
  if (error) return <PageError message={error} onRetry={refetch} />;

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Videos</h1>
          <p className="text-sm text-white/40 mt-1">
            {isAdmin ? "All submitted TikTok edits" : "Your submitted TikTok edits"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isAdmin && (
            <button onClick={handleRefreshAll} className="btn-secondary">
              <RefreshCw size={14} /> Refresh All
            </button>
          )}
          <button onClick={() => setShowSubmit(true)} className="btn-primary">
            <Plus size={16} /> Submit Video
          </button>
        </div>
      </div>

      <div className="flex gap-3">
        <select className="input max-w-[220px]" value={filterCampaign} onChange={(e) => setFilterCampaign(e.target.value)}>
          <option value="">All Campaigns</option>
          {campaigns?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="input max-w-[160px]" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="">All Status</option>
          <option value="PENDING">Pending</option>
          <option value="ACTIVE">Active</option>
          <option value="ERROR">Error</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      {videos && videos.length > 0 ? (
        <div className="space-y-3">
          {videos.map((v) => (
            <VideoRow key={v.id} video={v} isAdmin={isAdmin} onRefresh={() => handleRefreshOne(v.id)} onStatusChange={refetch} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No videos found"
          description="Submit your first TikTok edit to start tracking"
          action={<button onClick={() => setShowSubmit(true)} className="btn-primary"><Plus size={16} /> Submit Video</button>}
        />
      )}

      <SubmitVideoModal open={showSubmit} onClose={() => setShowSubmit(false)} onSubmitted={refetch} campaigns={campaigns || []} />
    </div>
  );
}

function VideoRow({ video: v, isAdmin, onRefresh, onStatusChange }: { video: Video; isAdmin: boolean; onRefresh: () => void; onStatusChange: () => void }) {
  const handleStatus = async (status: string) => {
    await api.updateStatus(v.id, status);
    onStatusChange();
  };

  return (
    <div className="card px-5 py-4">
      <div className="flex items-start gap-4">
        <div className="w-10 h-10 rounded-xl bg-surface-200/50 flex items-center justify-center shrink-0 mt-0.5">
          <PlayCircle size={18} className="text-white/30" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-sm font-medium truncate">{v.campaign?.name || "Unknown"}</span>
            <span className={statusColor(v.status)}>{v.status}</span>
            {v.status === "ERROR" && v.scrapeError && (
              <span className="text-[10px] text-red-400/60 flex items-center gap-1">
                <AlertCircle size={10} /> {v.scrapeError.slice(0, 60)}
              </span>
            )}
          </div>
          <a href={v.tiktokUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-brand-400 hover:underline flex items-center gap-1">
            {v.tiktokUrl.length > 65 ? v.tiktokUrl.slice(0, 65) + "..." : v.tiktokUrl}
            <ExternalLink size={10} />
          </a>
          <div className="text-[11px] text-white/25 mt-1">
            {v.user?.displayName && <span>{v.user.displayName} · </span>}
            Submitted {timeAgo(v.createdAt)}
            {v.lastScrapedAt && <span> · Scraped {formatDateTime(v.lastScrapedAt)}</span>}
          </div>
        </div>

        <div className="flex items-center gap-5 shrink-0">
          <div className="flex items-center gap-1 text-sm font-mono font-semibold"><Eye size={13} className="text-white/30" />{formatNumber(v.views)}</div>
          <div className="flex items-center gap-1 text-sm font-mono text-white/60"><Heart size={13} className="text-white/20" />{formatNumber(v.likes)}</div>
          <div className="flex items-center gap-1 text-sm font-mono text-white/60"><Share2 size={13} className="text-white/20" />{formatNumber(v.shares)}</div>
          <div className="flex items-center gap-1 text-sm font-mono text-white/60"><MessageCircle size={13} className="text-white/20" />{formatNumber(v.comments)}</div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button onClick={onRefresh} className="btn-ghost p-2" title="Refresh stats"><RefreshCw size={14} /></button>
          {isAdmin && v.status === "PENDING" && (
            <>
              <button onClick={() => handleStatus("ACTIVE")} className="btn-ghost p-2 text-emerald-400" title="Approve">✓</button>
              <button onClick={() => handleStatus("REJECTED")} className="btn-ghost p-2 text-red-400" title="Reject">✗</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function SubmitVideoModal({ open, onClose, onSubmitted, campaigns }: { open: boolean; onClose: () => void; onSubmitted: () => void; campaigns: Campaign[] }) {
  const [url, setUrl] = useState("");
  const [campaignId, setCampaignId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const activeCampaigns = campaigns.filter((c) => c.status === "ACTIVE");

  const handleSubmit = async () => {
    setError("");
    setSuccess(false);
    setLoading(true);
    try {
      await api.submit(url, campaignId);
      setSuccess(true);
      setUrl("");
      onSubmitted();
      setTimeout(() => { setSuccess(false); onClose(); }, 1500);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Submit TikTok Video">
      <div className="space-y-4">
        {error && <div className="text-sm text-red-400 bg-red-500/10 px-3 py-2 rounded-lg">{error}</div>}
        {success && <div className="text-sm text-emerald-400 bg-emerald-500/10 px-3 py-2 rounded-lg">Video submitted! Scraping stats...</div>}
        <div>
          <label className="label">Campaign</label>
          <select className="input" value={campaignId} onChange={(e) => setCampaignId(e.target.value)}>
            <option value="">Select a campaign...</option>
            {activeCampaigns.map((c) => <option key={c.id} value={c.id}>{c.name} — {c.artistName}</option>)}
          </select>
        </div>
        <div>
          <label className="label">TikTok Video URL</label>
          <input className="input" placeholder="https://www.tiktok.com/@user/video/1234567890" value={url} onChange={(e) => setUrl(e.target.value)} />
          <p className="text-[11px] text-white/25 mt-1">Accepted: tiktok.com/@user/video/..., vm.tiktok.com/..., vt.tiktok.com/...</p>
        </div>
        <button onClick={handleSubmit} disabled={loading || !url || !campaignId} className="btn-primary w-full">
          {loading ? "Submitting..." : "Submit Video"}
        </button>
      </div>
    </Modal>
  );
}
