import { useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { useAsync } from "../hooks/useAsync";
import {
  campaigns as api,
  admin as adminApi,
  type Campaign,
  type Promoter,
} from "../api/client";
import { formatNumber, formatDate, statusColor, formatCurrency } from "../lib/utils";
import { Spinner, EmptyState, PageError } from "../components/Feedback";
import Modal from "../components/Modal";
import { Plus, Megaphone, Users, Eye, ChevronRight, UserPlus, Trash2 } from "lucide-react";

export default function CampaignsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const { data: campaigns, loading, error, refetch } = useAsync<Campaign[]>(() => api.list(), []);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (loading) return <Spinner />;
  if (error) return <PageError message={error} onRetry={refetch} />;

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Campaigns</h1>
          <p className="text-sm text-white/40 mt-1">
            {isAdmin ? "Manage all promotion campaigns" : "Your active campaigns"}
          </p>
        </div>
        {isAdmin && (
          <button onClick={() => setShowCreate(true)} className="btn-primary">
            <Plus size={16} />
            New Campaign
          </button>
        )}
      </div>

      {campaigns && campaigns.length > 0 ? (
        <div className="grid gap-4">
          {campaigns.map((c) => (
            <div
              key={c.id}
              onClick={() => setSelectedId(c.id)}
              className="card-hover px-5 py-4 cursor-pointer flex items-center gap-5"
            >
              {/* Icon */}
              <div className="w-11 h-11 rounded-xl bg-accent-violet/10 flex items-center justify-center shrink-0">
                <Megaphone size={20} className="text-accent-violet" />
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">{c.name}</span>
                  <span className={statusColor(c.status)}>{c.status}</span>
                </div>
                <div className="text-xs text-white/40 mt-0.5">
                  {c.artistName} — {c.trackName}
                </div>
              </div>

              {/* Stats */}
              <div className="flex items-center gap-6 text-right shrink-0">
                <div>
                  <div className="text-sm font-mono font-semibold">{formatNumber(c.stats?.totalViews || 0)}</div>
                  <div className="text-[10px] text-white/30 flex items-center gap-1 justify-end">
                    <Eye size={10} /> views
                  </div>
                </div>
                <div>
                  <div className="text-sm font-mono">{c._count?.videos || 0}</div>
                  <div className="text-[10px] text-white/30">videos</div>
                </div>
                <div>
                  <div className="text-sm font-mono">{c._count?.members || 0}</div>
                  <div className="text-[10px] text-white/30 flex items-center gap-1 justify-end">
                    <Users size={10} /> members
                  </div>
                </div>
                <ChevronRight size={16} className="text-white/20" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No campaigns yet"
          description={isAdmin ? "Create your first campaign to get started" : "You haven't been assigned to any campaigns yet"}
          action={isAdmin ? (
            <button onClick={() => setShowCreate(true)} className="btn-primary">
              <Plus size={16} /> Create Campaign
            </button>
          ) : undefined}
        />
      )}

      {/* Create Modal */}
      {isAdmin && <CreateCampaignModal open={showCreate} onClose={() => setShowCreate(false)} onCreated={refetch} />}

      {/* Detail Modal */}
      {selectedId && (
        <CampaignDetailModal
          campaignId={selectedId}
          onClose={() => setSelectedId(null)}
          onChanged={refetch}
        />
      )}
    </div>
  );
}

// ─── Create Campaign Modal ──────────────────────────────
function CreateCampaignModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [form, setForm] = useState({ name: "", artistName: "", trackName: "", budget: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    setError("");
    setLoading(true);
    try {
      await api.create({
        name: form.name,
        artistName: form.artistName,
        trackName: form.trackName,
        budget: form.budget ? parseFloat(form.budget) : undefined,
        status: "ACTIVE",
      });
      onCreated();
      onClose();
      setForm({ name: "", artistName: "", trackName: "", budget: "" });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="New Campaign">
      <div className="space-y-4">
        {error && <div className="text-sm text-red-400 bg-red-500/10 px-3 py-2 rounded-lg">{error}</div>}
        <div>
          <label className="label">Campaign Name</label>
          <input className="input" placeholder="Summer Vibes Launch" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Artist Name</label>
            <input className="input" placeholder="DJ Veltrix" value={form.artistName} onChange={(e) => setForm({ ...form, artistName: e.target.value })} />
          </div>
          <div>
            <label className="label">Track Name</label>
            <input className="input" placeholder="Midnight Heat" value={form.trackName} onChange={(e) => setForm({ ...form, trackName: e.target.value })} />
          </div>
        </div>
        <div>
          <label className="label">Budget (USD, optional)</label>
          <input className="input" type="number" placeholder="5000" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} />
        </div>
        <button onClick={handleSubmit} disabled={loading || !form.name || !form.artistName || !form.trackName} className="btn-primary w-full">
          {loading ? "Creating..." : "Create Campaign"}
        </button>
      </div>
    </Modal>
  );
}

// ─── Campaign Detail Modal ──────────────────────────────
function CampaignDetailModal({
  campaignId,
  onClose,
  onChanged,
}: {
  campaignId: string;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const { data: campaign, loading, error, refetch } = useAsync(() => api.get(campaignId), [campaignId]);
  const { data: promoters } = useAsync<Promoter[]>(() => (isAdmin ? adminApi.promoters() : Promise.resolve([])), []);

  const [showAddMember, setShowAddMember] = useState(false);
  const [newMember, setNewMember] = useState({ userId: "", rateType: "CPM", rateAmount: "" });
  const [addError, setAddError] = useState("");

  const handleAddMember = async () => {
    setAddError("");
    try {
      await api.addMember(campaignId, {
        userId: newMember.userId,
        rateType: newMember.rateType,
        rateAmount: parseFloat(newMember.rateAmount),
      });
      setShowAddMember(false);
      setNewMember({ userId: "", rateType: "CPM", rateAmount: "" });
      refetch();
      onChanged();
    } catch (err: any) {
      setAddError(err.message);
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!confirm("Remove this promoter from the campaign?")) return;
    await api.removeMember(campaignId, memberId);
    refetch();
    onChanged();
  };

  if (loading) return <Modal open title="Loading..." onClose={onClose} wide><Spinner /></Modal>;
  if (error || !campaign) return <Modal open title="Error" onClose={onClose}><PageError message={error || "Not found"} /></Modal>;

  return (
    <Modal open title={campaign.name} onClose={onClose} wide>
      <div className="space-y-6">
        {/* Campaign info */}
        <div className="flex items-center gap-4">
          <div>
            <div className="text-white/50 text-sm">{campaign.artistName} — {campaign.trackName}</div>
            <div className="flex items-center gap-2 mt-1">
              <span className={statusColor(campaign.status)}>{campaign.status}</span>
              {campaign.budget && <span className="text-xs text-white/30">Budget: {formatCurrency(campaign.budget)}</span>}
              <span className="text-xs text-white/30">{formatDate(campaign.startDate)} → {formatDate(campaign.endDate)}</span>
            </div>
          </div>
        </div>

        {/* Members */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-white/70">Members ({campaign.members?.length || 0})</h3>
            {isAdmin && (
              <button onClick={() => setShowAddMember(!showAddMember)} className="btn-ghost text-xs">
                <UserPlus size={14} /> Add
              </button>
            )}
          </div>

          {/* Add member form */}
          {showAddMember && isAdmin && (
            <div className="bg-surface-100 rounded-xl p-4 mb-3 space-y-3">
              {addError && <div className="text-xs text-red-400">{addError}</div>}
              <select
                className="input"
                value={newMember.userId}
                onChange={(e) => setNewMember({ ...newMember, userId: e.target.value })}
              >
                <option value="">Select a promoter...</option>
                {promoters?.filter((p) => !campaign.members?.some((m) => m.userId === p.id)).map((p) => (
                  <option key={p.id} value={p.id}>{p.displayName} ({p.email})</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <select
                  className="input"
                  value={newMember.rateType}
                  onChange={(e) => setNewMember({ ...newMember, rateType: e.target.value })}
                >
                  <option value="CPM">CPM (per 1K views)</option>
                  <option value="PER_VIDEO">Per Video (flat)</option>
                </select>
                <input
                  className="input"
                  type="number"
                  step="0.01"
                  placeholder="Rate amount ($)"
                  value={newMember.rateAmount}
                  onChange={(e) => setNewMember({ ...newMember, rateAmount: e.target.value })}
                />
              </div>
              <button
                onClick={handleAddMember}
                disabled={!newMember.userId || !newMember.rateAmount}
                className="btn-primary text-xs"
              >
                Add Member
              </button>
            </div>
          )}

          {/* Members list */}
          <div className="space-y-2">
            {campaign.members?.map((m) => (
              <div key={m.id} className="flex items-center gap-3 bg-surface-100/50 rounded-xl px-4 py-3">
                <div className="w-8 h-8 rounded-full bg-brand-600/20 flex items-center justify-center text-xs font-bold text-brand-300">
                  {m.user?.displayName?.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium">{m.user?.displayName}</div>
                  <div className="text-[11px] text-white/30">{m.user?.email}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-mono font-semibold text-accent-lime">
                    {formatCurrency(m.rateAmount)}
                  </div>
                  <div className="text-[10px] text-white/30 uppercase">
                    {m.rateType === "CPM" ? "per 1K views" : "per video"}
                  </div>
                </div>
                {isAdmin && (
                  <button onClick={() => handleRemoveMember(m.id)} className="btn-ghost p-1.5 text-white/20 hover:text-red-400">
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            ))}
            {(!campaign.members || campaign.members.length === 0) && (
              <p className="text-xs text-white/30 text-center py-4">No members yet</p>
            )}
          </div>
        </div>

        {/* Videos summary */}
        <div>
          <h3 className="text-sm font-semibold text-white/70 mb-3">Videos ({campaign.videos?.length || 0})</h3>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {campaign.videos?.slice(0, 20).map((v) => (
              <div key={v.id} className="flex items-center gap-3 text-sm">
                <span className="text-white/50 flex-1 truncate">{v.user?.displayName}</span>
                <span className={statusColor(v.status)}>{v.status}</span>
                <span className="font-mono text-xs">{formatNumber(v.views)} views</span>
              </div>
            ))}
            {(!campaign.videos || campaign.videos.length === 0) && (
              <p className="text-xs text-white/30 text-center py-4">No videos submitted yet</p>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
