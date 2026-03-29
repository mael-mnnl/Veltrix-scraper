import { ReactNode } from "react";

interface StatCardProps {
  label: string;
  value: string | number;
  icon?: ReactNode;
  trend?: string;
  className?: string;
}

export default function StatCard({ label, value, icon, trend, className = "" }: StatCardProps) {
  return (
    <div className={`card px-5 py-4 ${className}`}>
      <div className="flex items-start justify-between mb-3">
        <span className="stat-label">{label}</span>
        {icon && <span className="text-white/20">{icon}</span>}
      </div>
      <div className="stat-value">{value}</div>
      {trend && <div className="text-xs text-emerald-400 mt-1">{trend}</div>}
    </div>
  );
}
