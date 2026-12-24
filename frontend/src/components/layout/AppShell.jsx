import { useState } from 'react';
import { NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import { Activity, Boxes, LayoutDashboard, LogOut, Menu, Waves, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLive } from '../../context/SocketContext';

const CONN_STYLE = {
  Live: {
    pill: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    dot: 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)] animate-pulse',
  },
  Reconnecting: {
    pill: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    dot: 'bg-amber-400 animate-pulse',
  },
  Offline: {
    pill: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
    dot: 'bg-rose-400',
  },
};

export default function AppShell() {
  const { token, user, logout } = useAuth();
  const { connection } = useLive();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const title = pathname === '/' ? 'Dashboard' : pathname === '/equipment' ? 'Equipment' : 'Equipment Details';
  if (!token) return <Navigate to="/login" replace />;

  const conn = CONN_STYLE[connection] || CONN_STYLE.Offline;
  const initials = (user?.name || 'DO')
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen text-slate-100 md:pl-64">
      <aside
        className={`${open ? 'flex' : 'hidden'} fixed inset-y-0 left-0 z-30 w-64 flex-col border-r border-slate-800/80 bg-[#070e1c]/95 backdrop-blur-xl md:flex`}
      >
        <div className="flex items-center justify-between border-b border-slate-800/70 px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="grid size-9 place-items-center rounded-lg bg-gradient-to-br from-blue-500 to-cyan-400 text-slate-950 shadow-lg shadow-blue-900/50">
              <Waves size={20} strokeWidth={2.4} />
            </div>
            <div>
              <p className="text-sm font-semibold tracking-tight text-white">EyeROV</p>
              <p className="text-[11px] font-medium uppercase tracking-wider text-cyan-400/90">
                Equipment Tracker
              </p>
            </div>
          </div>
          <button
            aria-label="Close menu"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white md:hidden"
            onClick={() => setOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-1.5 px-3 py-5">
          <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
            Operations
          </p>
          <NavLink
            to="/"
            end
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-gradient-to-r from-blue-600/90 to-cyan-600/80 text-white shadow-md shadow-blue-950/60'
                  : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
              }`
            }
          >
            <LayoutDashboard size={18} /> Dashboard
          </NavLink>
          <NavLink
            to="/equipment"
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-gradient-to-r from-blue-600/90 to-cyan-600/80 text-white shadow-md shadow-blue-950/60'
                  : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
              }`
            }
          >
            <Boxes size={18} /> Equipment
          </NavLink>
        </nav>

        <div className="border-t border-slate-800/70 p-3">
          <div className="mb-2 flex items-center gap-3 rounded-lg bg-slate-900/70 px-3 py-2.5">
            <div className="grid size-8 shrink-0 place-items-center rounded-full border border-cyan-500/30 bg-cyan-500/15 text-xs font-semibold text-cyan-300">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-slate-100">{user?.name || 'Operator'}</p>
              <p className="truncate text-[11px] text-slate-400">{user?.email || 'Authenticated session'}</p>
            </div>
          </div>
          <button
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-300"
            onClick={logout}
          >
            <LogOut size={16} /> Log out
          </button>
        </div>
      </aside>

      {open && (
        <button
          aria-label="Close menu"
          className="fixed inset-0 z-20 bg-black/60 backdrop-blur-xs md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b border-slate-800/80 bg-[#070e1c]/80 px-4 backdrop-blur-xl md:px-8">
        <button
          aria-label="Open menu"
          className="rounded-lg border border-slate-800 p-2 text-slate-300 hover:bg-slate-800 md:hidden"
          onClick={() => setOpen(true)}
        >
          <Menu size={18} />
        </button>
        <div className="flex items-center gap-2.5">
          <Activity size={16} className="hidden text-cyan-400 sm:block" />
          <span className="text-sm font-semibold tracking-tight text-slate-100">{title}</span>
        </div>

        <div className="ml-auto flex items-center gap-3">
          <span
            role="status"
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${conn.pill}`}
          >
            <span className={`size-2 rounded-full ${conn.dot}`} />
            {connection}
          </span>
          <button
            className="hidden cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700/70 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:bg-slate-800 hover:text-white sm:inline-flex"
            onClick={logout}
          >
            <LogOut size={14} /> Log out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl p-4 md:p-8">
        <Outlet />
      </main>
    </div>
  );
}
