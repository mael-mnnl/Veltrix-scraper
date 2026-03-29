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
  Eye,
  Heart,
  Share2,
  MessageCircle,
  ExternalLink,
  CheckCircle,
  XCircle,
  RotateCcw,
} from "lucide-react";

export default function VideosPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const [filterCampaign, setFilterCampaign] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  const { data: videos, loading, error, refetch } = useAsync<Video[]>(
    () => api.list({ campaignId: filterCampaign || undefined, status: filterStatus || undefined }),
    [filterCampaign, filterStatus]
  );
  const { data: campaigns } = useAsync<Campaign[]>(() => campaignsApi.list(), []);

  const [showSubmit, setShowSubmit] = useState(false);
  const [refreshingAll, setRefreshingAll] = useState(false);

  const handleRefreshAll = async () => {
    setRefreshingAll(true);
    try {
      await api.refreshAll();
      setTimeout(refetch, 2000);
    } finally {
      setRefreshingAll(false);
    }
  };

  const handleRefreshOne = async (id: string) => {
    await api.refresh(id);
    setTimeout(refetch, 2000);
  };

  const handleStatusChange = async (id: string, status: string) => {
    await api.updateStatus(id, status);
    refetch();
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
        <div className="flex items-center gap-3">
          {isAdmin && (
            <button onClick={handleRefreshAll} disabled={refreshingAll} className="btn-secondary">
              <RefreshCw size={15} className={refreshingAll ? "animate-spin" : ""} />
              Refresh All Stats
            </button>
          )}
          <button onClick={() => setShowSubmit(true)} className="btn-primary">
            <Plus size={16} />
            Submit Video
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <select className="input w-auto min-w-[180px]" value={filterCampaign} onChange={(e) => setFilterCampaign(e.target.value)}>
          <option value="">All Campaigns</option>
          {campaigns?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="input w-auto min-w-[140px]" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="">All Status</option>
          <option value="PENDING">Pending</option>
          <option value="ACTIVE">Active</option>
          <option value="REJECTED">Rejected</option>
          <option value="ERROR">Error</option>
        </select>
        <span className="text-xs text-white/30 ml-2">{videos?.length || 0} video{(videos?.length || 0) !== 1 ? "s" : ""}</span>
      </div>

      {videos && videos.length > 0 ? (
        <div className="space-y-3">
          {videos.map((v) => (
            <div key={v.id} className="card-hover px-5 py-4">
              <div className="flex items-start gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    {isAdmin && <span className="text-sm font-medium text-white/70">{v.user?.displayName}</span>}
                    <span className="text-xs text-white/30">{v.campaign?.name}</span>
                    <span className={statusColor(v.status)}>{v.status}</span>
                  </div>
                  <a href={v.tiktokUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-brand-400 hover:text-brand-300 hover:underline inline-flex items-center gap-1 truncate max-w-md">
                    {v.tiktokUrl} <ExternalLink size={12} />
                  </a>
                  <div className="flex items-center gap-1 mt-1.5 text-[11px] text-white/25">
                    <span>Submitted {timeAgo(v.createdAt)}</span>
                    {v.lastScrapedAt && <><span className="mx-1">·</span><span>Scraped {formatDateTime(v.lastScrapedAt)}</span></>}
                    {v.scrapeError && <><span className="mx-1">·</span><span className="text-red-400">Error: {v.scrapeError}</span></>}
                  </div>
                </div>

                <div className="flex items-center gap-5 shrink-0">
                  <div className="flex items-center gap-1 text-sm font-mono font-semibold"><Eye size={13} className="text-white/30" />{formatNumber(v.views)}</div>
                  <div className="flex items-center gap-1 text-sm font-mono text-white/60"><Heart size={13} className="text-white/30" />{formatNumber(v.likes)}</div>
                  <div className="flex items-center gap-1 text-sm font-mono text-white/60"><Share2 size={13} className="text-white/30" />{formatNumber(v.shares)}</div>
                  <div className="flex items-center gap-1 text-sm font-mono text-white/60"><MessageCircle size={13} className="text-white/30" />{formatNumber(v.comments)}</div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button onClick={() => handleRefreshOne(v.id)} className="btn-ghost p-2" title="Refresh stats"><RotateCcw size={14} /></button>
                  {isAdmin && v.status === "PENDING" && (
                    <>
                      <button onClick={() => handleStatusChange(v.id, "ACTIVE")} className="btn-ghost p-2 text-emerald-400" title="Approve"><CheckCircle size={14} /></button>
                      <button onClick={() => handleStatusChange(v.id, "REJECTED")} className="btn-ghost p-2 text-red-400" title="Reject"><XCircle size={14} /></button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState title="No videos found" description="Submit your first TikTok edit to start tracking performance"
          action={<button onClick={() => setShowSubmit(true)} className="btn-primary"><Plus size={16} /> Submit Video</button>}
        />
      )}

      <SubmitVideoModal open={showSubmit} onClose={() => setShowSubmit(false)} onSubmitted={refetch} campaigns={campaigns || []} />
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
    setError(""); setSuccess(false); setLoading(true);
    try {
      await api.submit(url, campaignId);
      setSuccess(true); setUrl("");
      onSubmitted();
      setTimeout(() => { setSuccess(false); onClose(); }, 1500);
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title="Submit TikTok Video">
      <div className="space-y-4">
        {error && <div className="text-sm text-red-400 bg-red-500/10 px-3 py-2 rounded-lg">{error}</div>}
        {success && <div className="text-sm text-emerald-400 bg-emerald-500/10 px-3 py-2 rounded-lg">Video submitted! Stats will be fetched shortly.</div>}
        <div>
          <label className="label">Campaign</label>
          <select className="input" value={campaignId} onChange={(e) => setCampaignId(e.target.value)}>
            <option value="">Select a campaign...</option>
            {activeCampaigns.map((c) => <option key={c.id} value={c.id}>{c.name} — {c.artistName}</option>)}
          </select>
        </div>
        <div>
          <label className="label">TikTok Video URL</label>
          <input className="input" placeholder="https://www.tiktok.com/@user/video/123456789" value={url} onChange={(e) => setUrl(e.target.value)} />
          <p className="text-[11px] text-white/25 mt-1">Supports full URLs and short links (vm.tiktok.com, vt.tiktok.com)</p>
        </div>
        <button onClick={handleSubmit} disabled={loading || !url || !campaignId} className="btn-primary w-full">
          {loading ? "Submitting..." : "Submit Video"}
        </button>
      </div>
    </Modal>
  );
}
