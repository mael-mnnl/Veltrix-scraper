import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import {
  LayoutDashboard,
  Megaphone,
  PlayCircle,
  Wallet,
  Users,
  LogOut,
  Music2,
} from "lucide-react";

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === "ADMIN";

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
      isActive
        ? "bg-accent-lime/10 text-accent-lime"
        : "text-white/50 hover:text-white/80 hover:bg-surface-200/30"
    }`;

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-64 bg-surface-50 border-r border-surface-200/40 flex flex-col z-30">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-6 border-b border-surface-200/30">
        <div className="w-9 h-9 rounded-xl bg-accent-lime/20 flex items-center justify-center">
          <Music2 size={18} className="text-accent-lime" />
        </div>
        <div>
          <div className="font-bold text-sm tracking-tight">Veltrix Records</div>
          <div className="text-[10px] text-white/30 uppercase tracking-widest">
            {isAdmin ? "Admin Panel" : "Promoter"}
          </div>
        </div>
      </div>

      {/* Nav links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <NavLink to="/" className={linkClass} end>
          <LayoutDashboard size={18} />
          Dashboard
        </NavLink>

        <NavLink to="/campaigns" className={linkClass}>
          <Megaphone size={18} />
          Campaigns
        </NavLink>

        <NavLink to="/videos" className={linkClass}>
          <PlayCircle size={18} />
          Videos
        </NavLink>

        <NavLink to="/payments" className={linkClass}>
          <Wallet size={18} />
          Payments
        </NavLink>

        {isAdmin && (
          <NavLink to="/promoters" className={linkClass}>
            <Users size={18} />
            Promoters
          </NavLink>
        )}
      </nav>

      {/* User section */}
      <div className="px-4 py-4 border-t border-surface-200/30">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-brand-600/30 flex items-center justify-center text-xs font-bold text-brand-300">
            {user?.displayName?.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium truncate">{user?.displayName}</div>
            <div className="text-[11px] text-white/30 truncate">{user?.email}</div>
          </div>
        </div>
        <button onClick={handleLogout} className="btn-ghost w-full justify-start text-white/40 hover:text-red-400">
          <LogOut size={16} />
          Log out
        </button>
      </div>
    </aside>
  );
}
