import { useState } from 'react';
import { NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import { Boxes, LayoutDashboard, LogOut, Menu } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLive } from '../../context/SocketContext';

const DOT = { Live: 'bg-green-400', Reconnecting: 'bg-amber-400', Offline: 'bg-red-400' };

export default function AppShell() {
  const { token, user, logout } = useAuth();
  const { connection } = useLive();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const title = pathname === '/' ? 'Dashboard' : pathname === '/equipment' ? 'Equipment' : 'Equipment details';
  if (!token) return <Navigate to="/login" replace />;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 md:pl-60">
      <aside className={`${open ? 'block' : 'hidden'} fixed inset-y-0 left-0 z-20 w-60 bg-navy p-4 text-white md:block`}>
        <p className="mb-8 text-lg font-semibold">EyeROV<span className="block text-sm font-normal text-blue-200">Equipment Tracker</span></p>
        <nav className="space-y-1">
          <NavLink to="/" end onClick={() => setOpen(false)}
            className={({ isActive }) => `flex gap-3 rounded-md px-3 py-2 text-sm ${isActive ? 'bg-blue-600' : 'hover:bg-navy-soft'}`}>
            <LayoutDashboard size={18} /> Dashboard
          </NavLink>
          <NavLink to="/equipment" onClick={() => setOpen(false)}
            className={({ isActive }) => `flex gap-3 rounded-md px-3 py-2 text-sm ${isActive ? 'bg-blue-600' : 'hover:bg-navy-soft'}`}>
            <Boxes size={18} /> Equipment
          </NavLink>
        </nav>
      </aside>
      {open && <button aria-label="Close menu" className="fixed inset-0 z-10 bg-black/40 md:hidden" onClick={() => setOpen(false)} />}
      <header className="flex items-center gap-4 bg-navy-soft px-4 py-3 text-sm text-white">
        <button aria-label="Open menu" className="md:hidden" onClick={() => setOpen(true)}><Menu /></button>
        <span className="font-medium">{title}</span>
        <span role="status" className="ml-auto flex items-center gap-2"><span className={`size-2 rounded-full ${DOT[connection]}`} />{connection}</span>
        <span className="hidden sm:inline">{user?.name}</span>
        <button className="flex items-center gap-2 hover:text-blue-200" onClick={logout}><LogOut size={16} /> Log out</button>
      </header>
      <main className="mx-auto max-w-6xl p-4 md:p-8"><Outlet /></main>
    </div>
  );
}
