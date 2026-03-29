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
import { Spinner, EmptyState, PageError } from "../components/Feedback";
import StatCard from "../components/StatCard";
import Modal from "../components/Modal";
import { Calculator, Wallet, Clock, CheckCircle2, DollarSign, Check, ChevronsUp } from "lucide-react";

export default function PaymentsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const [filterStatus, setFilterStatus] = useState("");
  const [showCalc, setShowCalc] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const { data: payments, loading, error, refetch } = useAsync<Payment[]>(
    () => api.list({ status: filterStatus || undefined }),
    [filterStatus]
  );
  const { data: summary } = useAsync<PaymentSummary>(() => api.summary(), []);

  const toggleSelect = (id: string) => {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  };

  const selectAll = () => {
    if (!payments) return;
    const filterable = payments.filter((p) => {
      if (filterStatus === "PENDING") return p.status === "PENDING";
      if (filterStatus === "APPROVED") return p.status === "APPROVED";
      return p.status === "PENDING" || p.status === "APPROVED";
    });
    setSelected(new Set(filterable.map((p) => p.id)));
  };

  const handleBulkApprove = async () => {
    const ids = Array.from(selected);
    if (ids.length === 0) return;
    await api.bulkApprove(ids);
    setSelected(new Set());
    refetch();
  };

  const handleBulkPaid = async () => {
    const ids = Array.from(selected);
    if (ids.length === 0) return;
    await api.bulkPaid(ids);
    setSelected(new Set());
    refetch();
  };

  const handleSingleStatus = async (id: string, status: string) => {
    await api.updateStatus(id, status);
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
          <button onClick={() => setShowCalc(true)} className="btn-primary">
            <Calculator size={16} /> Calculate Payments
          </button>
        )}
      </div>

      {/* Summary stats */}
      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Pending" value={formatCurrency(summary.pending.amount)} icon={<Clock size={18} />} />
          <StatCard label="Approved" value={formatCurrency(summary.approved.amount)} icon={<CheckCircle2 size={18} />} />
          <StatCard label="Paid" value={formatCurrency(summary.paid.amount)} icon={<DollarSign size={18} />} />
          <StatCard label="Total" value={formatCurrency(summary.total)} icon={<Wallet size={18} />} />
        </div>
      )}

      {/* Filters + bulk actions */}
      <div className="flex items-center gap-3">
        <select className="input max-w-[160px]" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="">All Status</option>
          <option value="PENDING">Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="PAID">Paid</option>
        </select>

        {isAdmin && selected.size > 0 && (
          <div className="flex items-center gap-2 ml-auto">
            <span className="text-xs text-white/40">{selected.size} selected</span>
            <button onClick={handleBulkApprove} className="btn-secondary text-xs">
              <Check size={14} /> Approve
            </button>
            <button onClick={handleBulkPaid} className="btn-primary text-xs">
              <ChevronsUp size={14} /> Mark Paid
            </button>
          </div>
        )}
        {isAdmin && payments && payments.length > 0 && selected.size === 0 && (
          <button onClick={selectAll} className="btn-ghost text-xs ml-auto">Select all</button>
        )}
      </div>

      {/* Payment list */}
      {payments && payments.length > 0 ? (
        <div className="space-y-2">
          {payments.map((p) => (
            <div
              key={p.id}
              className={`card px-5 py-4 flex items-center gap-4 transition-all ${
                selected.has(p.id) ? "border-accent-lime/40 bg-accent-lime/5" : ""
              }`}
            >
              {isAdmin && (
                <input
                  type="checkbox"
                  checked={selected.has(p.id)}
                  onChange={() => toggleSelect(p.id)}
                  className="w-4 h-4 rounded border-surface-300 bg-surface-200 accent-accent-lime"
                />
              )}

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{p.user?.displayName || "—"}</span>
                  <span className={statusColor(p.status)}>{p.status}</span>
                </div>
                <div className="text-xs text-white/30 mt-0.5">
                  {p.campaign?.name} · {formatDate(p.periodStart)} → {formatDate(p.periodEnd)} · {p.videoCount} videos · {p.totalViews.toLocaleString()} views
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="text-lg font-mono font-bold text-accent-lime">{formatCurrency(p.amount)}</div>
                {p.paidAt && <div className="text-[10px] text-white/25">Paid {formatDate(p.paidAt)}</div>}
              </div>

              {isAdmin && p.status !== "PAID" && (
                <div className="flex items-center gap-1 shrink-0">
                  {p.status === "PENDING" && (
                    <button onClick={() => handleSingleStatus(p.id, "APPROVED")} className="btn-ghost p-2 text-emerald-400" title="Approve">
                      <Check size={14} />
                    </button>
                  )}
                  {p.status === "APPROVED" && (
                    <button onClick={() => handleSingleStatus(p.id, "PAID")} className="btn-ghost p-2 text-accent-lime" title="Mark Paid">
                      <DollarSign size={14} />
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <EmptyState title="No payments yet" description={isAdmin ? "Calculate payments from the campaign view" : "Your earnings will appear here"} />
      )}

      {isAdmin && <CalculateModal open={showCalc} onClose={() => setShowCalc(false)} onDone={refetch} />}
    </div>
  );
}

function CalculateModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const { data: campaigns } = useAsync<Campaign[]>(() => campaignsApi.list(), []);
  const [campaignId, setCampaignId] = useState("");
  const [periodStart, setPeriodStart] = useState("");
  const [periodEnd, setPeriodEnd] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");

  const handleCalc = async () => {
    setError("");
    setResult("");
    setLoading(true);
    try {
      const res = await api.calculate(
        campaignId,
        new Date(periodStart).toISOString(),
        new Date(periodEnd).toISOString()
      );
      setResult(res.message);
      onDone();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Calculate Payments">
      <div className="space-y-4">
        {error && <div className="text-sm text-red-400 bg-red-500/10 px-3 py-2 rounded-lg">{error}</div>}
        {result && <div className="text-sm text-emerald-400 bg-emerald-500/10 px-3 py-2 rounded-lg">{result}</div>}
        <div>
          <label className="label">Campaign</label>
          <select className="input" value={campaignId} onChange={(e) => setCampaignId(e.target.value)}>
            <option value="">Select...</option>
            {campaigns?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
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
        <button onClick={handleCalc} disabled={loading || !campaignId || !periodStart || !periodEnd} className="btn-primary w-full">
          {loading ? "Calculating..." : "Calculate"}
        </button>
      </div>
    </Modal>
  );
}
