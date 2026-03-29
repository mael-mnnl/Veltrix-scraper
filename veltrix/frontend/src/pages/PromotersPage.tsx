import { useAsync } from "../hooks/useAsync";
import { admin as api, type Promoter } from "../api/client";
import { formatDate } from "../lib/utils";
import { Spinner, EmptyState, PageError } from "../components/Feedback";
import { Users, PlayCircle, Wallet, Megaphone } from "lucide-react";

export default function PromotersPage() {
  const { data: promoters, loading, error, refetch } = useAsync<Promoter[]>(
    () => api.promoters(),
    []
  );

  if (loading) return <Spinner />;
  if (error) return <PageError message={error} onRetry={refetch} />;

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Promoters</h1>
        <p className="text-sm text-white/40 mt-1">
          All registered promoters ({promoters?.length || 0})
        </p>
      </div>

      {promoters && promoters.length > 0 ? (
        <div className="space-y-3">
          {promoters.map((p) => (
            <div key={p.id} className="card-hover px-5 py-4 flex items-center gap-4">
              {/* Avatar */}
              <div className="w-10 h-10 rounded-full bg-brand-600/20 flex items-center justify-center text-sm font-bold text-brand-300 shrink-0">
                {p.displayName.charAt(0).toUpperCase()}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold">{p.displayName}</div>
                <div className="text-[11px] text-white/30">{p.email}</div>
                {p.paymentInfo && (
                  <div className="text-[11px] text-white/20 mt-0.5">
                    Payment: {p.paymentInfo}
                  </div>
                )}
              </div>

              {/* Stats */}
              <div className="flex items-center gap-6 shrink-0">
                <div className="text-center">
                  <div className="text-sm font-mono font-semibold flex items-center gap-1.5">
                    <PlayCircle size={13} className="text-white/25" />
                    {p._count.videos}
                  </div>
                  <div className="text-[10px] text-white/25">videos</div>
                </div>
                <div className="text-center">
                  <div className="text-sm font-mono flex items-center gap-1.5">
                    <Megaphone size={13} className="text-white/25" />
                    {p._count.campaignMemberships}
                  </div>
                  <div className="text-[10px] text-white/25">campaigns</div>
                </div>
                <div className="text-center">
                  <div className="text-sm font-mono flex items-center gap-1.5">
                    <Wallet size={13} className="text-white/25" />
                    {p._count.payments}
                  </div>
                  <div className="text-[10px] text-white/25">payments</div>
                </div>
                <div className="text-[11px] text-white/20 min-w-[80px] text-right">
                  Joined {formatDate(p.createdAt)}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No promoters yet"
          description="Promoters will appear here once they register"
          action={
            <div className="flex items-center gap-2 text-white/25">
              <Users size={16} />
              <span className="text-xs">Share your registration link with promoters</span>
            </div>
          }
        />
      )}
    </div>
  );
}
