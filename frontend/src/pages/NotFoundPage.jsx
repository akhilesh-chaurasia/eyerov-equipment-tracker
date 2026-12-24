import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function NotFoundPage() {
  const { token } = useAuth();
  return (
    <main className="grid min-h-screen place-items-center p-4">
      <div className="card w-full max-w-sm p-8 text-center">
        <div className="mx-auto mb-4 grid size-12 place-items-center rounded-xl border border-slate-700 bg-slate-800/70 text-cyan-400">
          <Compass size={24} />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-white">Page not found</h1>
        <p className="mt-1.5 text-sm text-slate-400">
          The route you requested does not exist.
        </p>
        <Link className="btn-primary mt-6 w-full" to={token ? '/' : '/login'}>
          {token ? 'Go to dashboard' : 'Go to sign in'}
        </Link>
      </div>
    </main>
  );
}
