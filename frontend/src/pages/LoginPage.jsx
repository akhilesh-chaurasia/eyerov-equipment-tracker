import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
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
    try { await login(form); } catch (err) { setError(message(err)); setBusy(false); }
  };
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  return (
    <main className="grid min-h-screen place-items-center bg-navy p-4">
      <form noValidate onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-lg bg-white p-8 text-slate-900">
        <h1 className="text-xl font-semibold">EyeROV Equipment Tracker</h1>
        <label className="block text-sm">Email
          <input className="field mt-1" name="email" type="email" required autoComplete="username" value={form.email} onChange={set} />
        </label>
        <label className="block text-sm">Password
          <span className="mt-1 flex gap-2">
            <input className="field" name="password" type={show ? 'text' : 'password'} required autoComplete="current-password" value={form.password} onChange={set} />
            <button type="button" className="btn-ghost" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}>
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </span>
        </label>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <p className="text-xs text-slate-600">Demo: demo@eyerov.example / EyeROV-demo-2026 (after seeding with the defaults)</p>
      </form>
    </main>
  );
}
