import { useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { useAsync } from "../hooks/useAsync";
import {
  payments as api,
  campaigns as campaignsApi,
  type Payment,
  type PaymentSummary,
  type Campaign,
} from "../api/client";
import { formatCurrency, formatDate, statusColor } from "../lib/utils";
import StatCard from "../components/StatCard";
import { Spinner, EmptyState, PageError } from "../components/Feedback";
import Modal from "../components/Modal";
import {
  Calculator,
  Wallet,
  Clock,
  CheckCircle2,
  BadgeDollarSign,
  Check,
  ChevronsUp,
} from "lucide-react";

export default function PaymentsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const [filterStatus, setFilterStatus] = useState("");
  const { data: payments, loading, error, refetch } = useAsync<Payment[]>(
    () => api.list({ status: filterStatus || undefined }),
    [filterStatus]
  );
  const { data: summary } = useAsync<PaymentSummary>(() => api.summary(), []);
  const { data: campaigns } = useAsync<Campaign[]>(() => campaignsApi.list(), []);

  const [showCalculate, setShowCalculate] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const toggleSelect = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };

  const selectAllPending = () => {
    const pendingIds = payments?.filter((p) => p.status === "PENDING").map((p) => p.id) || [];
    setSelected(new Set(pendingIds));
  };

  const selectAllApproved = () => {
    const approvedIds = payments?.filter((p) => p.status === "APPROVED").map((p) => p.id) || [];
    setSelected(new Set(approvedIds));
  };

  const handleBulkApprove = async () => {
    if (selected.size === 0) return;
    await api.bulkApprove(Array.from(selected));
    setSelected(new Set());
    refetch();
  };

  const handleBulkPaid = async () => {
    if (selected.size === 0) return;
    await api.bulkPaid(Array.from(selected));
    setSelected(new Set());
    refetch();
  };

  if (loading) return <Spinner />;
  if (error) return <PageError message={error} onRetry={refetch} />;

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Payments</h1>
          <p className="text-sm text-white/40 mt-1">
            {isAdmin ? "Manage promoter payouts" : "Your earnings and payouts"}
          </p>
        </div>
        {isAdmin && (
          <button onClick={() => setShowCalculate(true)} className="btn-primary">
            <Calculator size={16} />
            Calculate Payments
          </button>
        )}
      </div>

      {/* Summary cards */}
      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Pending" value={formatCurrency(summary.pending.amount)} icon={<Clock size={18} />} />
          <StatCard label="Approved" value={formatCurrency(summary.approved.amount)} icon={<CheckCircle2 size={18} />} />
          <StatCard label="Paid" value={formatCurrency(summary.paid.amount)} icon={<BadgeDollarSign size={18} />} />
          <StatCard label="Total" value={formatCurrency(summary.total)} icon={<Wallet size={18} />} />
        </div>
      )}

      {/* Filters + bulk actions */}
      <div className="flex items-center gap-3">
        <select className="input w-auto min-w-[140px]" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="">All Status</option>
          <option value="PENDING">Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="PAID">Paid</option>
        </select>

        {isAdmin && (
          <div className="flex items-center gap-2 ml-auto">
            {selected.size > 0 && (
              <span className="text-xs text-white/40">{selected.size} selected</span>
            )}
            <button onClick={selectAllPending} className="btn-ghost text-xs">Select Pending</button>
            <button onClick={selectAllApproved} className="btn-ghost text-xs">Select Approved</button>
            <button onClick={handleBulkApprove} disabled={selected.size === 0} className="btn-secondary text-xs">
              <ChevronsUp size={14} /> Bulk Approve
            </button>
            <button onClick={handleBulkPaid} disabled={selected.size === 0} className="btn-secondary text-xs">
              <Check size={14} /> Bulk Mark Paid
            </button>
          </div>
        )}
      </div>

      {/* Payment list */}
      {payments && payments.length > 0 ? (
        <div className="space-y-2">
          {/* Header */}
          <div className="grid grid-cols-12 gap-4 px-5 py-2 text-[11px] text-white/30 uppercase tracking-wider font-medium">
            {isAdmin && <div className="col-span-1">Sel</div>}
            <div className={isAdmin ? "col-span-2" : "col-span-3"}>Promoter</div>
            <div className="col-span-2">Campaign</div>
            <div className="col-span-1 text-right">Videos</div>
            <div className="col-span-1 text-right">Views</div>
            <div className="col-span-2 text-right">Amount</div>
            <div className="col-span-1">Status</div>
            <div className="col-span-2">Period</div>
          </div>

          {payments.map((p) => (
            <div key={p.id} className="card-hover grid grid-cols-12 gap-4 px-5 py-3 items-center">
              {isAdmin && (
                <div className="col-span-1">
                  <input
                    type="checkbox"
                    checked={selected.has(p.id)}
                    onChange={() => toggleSelect(p.id)}
                    className="w-4 h-4 rounded bg-surface-200 border-surface-300 accent-accent-lime"
                  />
                </div>
              )}
              <div className={isAdmin ? "col-span-2" : "col-span-3"}>
                <div className="text-sm font-medium truncate">{p.user?.displayName}</div>
                <div className="text-[11px] text-white/25 truncate">{p.user?.email}</div>
              </div>
              <div className="col-span-2 text-sm text-white/60 truncate">{p.campaign?.name}</div>
              <div className="col-span-1 text-sm font-mono text-right text-white/50">{p.videoCount}</div>
              <div className="col-span-1 text-sm font-mono text-right text-white/50">{p.totalViews.toLocaleString()}</div>
              <div className="col-span-2 text-right">
                <span className="text-sm font-mono font-semibold text-accent-lime">{formatCurrency(p.amount)}</span>
              </div>
              <div className="col-span-1">
                <span className={statusColor(p.status)}>{p.status}</span>
              </div>
              <div className="col-span-2 text-[11px] text-white/30">
                {formatDate(p.periodStart)} → {formatDate(p.periodEnd)}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No payments found"
          description={isAdmin ? "Calculate payments for a campaign to get started" : "Your payments will appear here once calculated"}
        />
      )}

      {/* Calculate Modal */}
      {isAdmin && (
        <CalculateModal
          open={showCalculate}
          onClose={() => setShowCalculate(false)}
          onCalculated={refetch}
          campaigns={campaigns || []}
        />
      )}
    </div>
  );
}

function CalculateModal({
  open,
  onClose,
  onCalculated,
  campaigns,
}: {
  open: boolean;
  onClose: () => void;
  onCalculated: () => void;
  campaigns: Campaign[];
}) {
  const [campaignId, setCampaignId] = useState("");
  const [periodStart, setPeriodStart] = useState("");
  const [periodEnd, setPeriodEnd] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<string | null>(null);

  const handleCalculate = async () => {
    setError(""); setResult(null); setLoading(true);
    try {
      const start = new Date(periodStart).toISOString();
      const end = new Date(periodEnd).toISOString();
      const res = await api.calculate(campaignId, start, end);
      setResult(res.message);
      onCalculated();
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title="Calculate Payments">
      <div className="space-y-4">
        {error && <div className="text-sm text-red-400 bg-red-500/10 px-3 py-2 rounded-lg">{error}</div>}
        {result && <div className="text-sm text-emerald-400 bg-emerald-500/10 px-3 py-2 rounded-lg">{result}</div>}

        <div>
          <label className="label">Campaign</label>
          <select className="input" value={campaignId} onChange={(e) => setCampaignId(e.target.value)}>
            <option value="">Select a campaign...</option>
            {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Period Start</label>
            <input type="date" className="input" value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} />
          </div>
          <div>
            <label className="label">Period End</label>
            <input type="date" className="input" value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} />
          </div>
        </div>

        <button onClick={handleCalculate} disabled={loading || !campaignId || !periodStart || !periodEnd} className="btn-primary w-full">
          {loading ? "Calculating..." : "Calculate Payments"}
        </button>

        <p className="text-[11px] text-white/25">
          This will calculate what's owed to each promoter based on their rate and video performance during the selected period. Payment records will be created with PENDING status.
        </p>
      </div>
    </Modal>
  );
}
