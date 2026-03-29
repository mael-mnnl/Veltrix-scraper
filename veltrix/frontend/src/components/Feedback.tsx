import { Loader2, Inbox } from "lucide-react";

export function Spinner({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center py-12 ${className}`}>
      <Loader2 className="animate-spin text-white/30" size={28} />
    </div>
  );
}

export function EmptyState({
  title = "Nothing here yet",
  description = "",
  action,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-14 h-14 rounded-2xl bg-surface-200/30 flex items-center justify-center mb-4">
        <Inbox size={24} className="text-white/20" />
      </div>
      <h3 className="text-sm font-semibold text-white/60 mb-1">{title}</h3>
      {description && <p className="text-xs text-white/30 max-w-xs">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function PageError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="text-sm text-red-400 mb-2">{message}</div>
      {onRetry && (
        <button onClick={onRetry} className="btn-secondary text-xs">
          Try again
        </button>
      )}
    </div>
  );
}
