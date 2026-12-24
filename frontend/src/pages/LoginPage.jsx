import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, Waves } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { message } from '../api/axiosClient';

export default function LoginPage() {
  const { token, login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (token) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return setError('Enter a valid email address.');
    if (!form.password) return setError('Enter your password.');
    setBusy(true);
    setError('');
    try {
      await login(form);
    } catch (err) {
      setError(message(err));
      setBusy(false);
    }
  };
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden p-4">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 h-96 w-[44rem] -translate-x-1/2 rounded-full bg-blue-600/20 blur-3xl"
      />
      <div className="relative w-full max-w-md rounded-2xl border border-slate-800/90 bg-[#0b1324]/90 p-8 shadow-2xl shadow-black/60 backdrop-blur-xl">
        <div className="mb-7 flex flex-col items-center text-center">
          <div className="mb-4 grid size-12 place-items-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 text-slate-950 shadow-lg shadow-blue-900/50">
            <Waves size={26} strokeWidth={2.4} />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">EyeROV Equipment Tracker</h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Sign in to monitor and manage underwater robotics assets in real time.
          </p>
        </div>

        <form noValidate onSubmit={submit} className="space-y-4">
          <label className="block text-xs font-medium uppercase tracking-wider text-slate-400">
            Email
            <span className="relative mt-1.5 block">
              <Mail size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-500" />
              <input
                className="field pl-9 normal-case tracking-normal"
                name="email"
                type="email"
                placeholder="demo@eyerov.example"
                required
                autoComplete="username"
                value={form.email}
                onChange={set}
              />
            </span>
          </label>

          <label className="block text-xs font-medium uppercase tracking-wider text-slate-400">
            Password
            <span className="mt-1.5 flex gap-2">
              <span className="relative flex-1">
                <Lock size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-500" />
                <input
                  className="field pl-9 normal-case tracking-normal"
                  name="password"
                  type={show ? 'text' : 'password'}
                  placeholder="Enter password"
                  required
                  autoComplete="current-password"
                  value={form.password}
                  onChange={set}
                />
              </span>
              <button
                type="button"
                className="btn-ghost px-3"
                aria-label={show ? 'Hide password' : 'Show password'}
                onClick={() => setShow(!show)}
              >
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </span>
          </label>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-sm text-rose-300"
            >
              {error}
            </p>
          )}

          <button className="btn-primary w-full py-2.5" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <div className="mt-6 rounded-lg border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 text-center text-xs text-slate-400">
          Demo account:{' '}
          <span className="font-mono text-cyan-300">demo@eyerov.example</span>
          {' / '}
          <span className="font-mono text-cyan-300">EyeROV-demo-2026</span>
        </div>
      </div>
    </main>
  );
}
