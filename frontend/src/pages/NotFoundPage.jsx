import { Link } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';

export default function NotFoundPage() {
  const { token } = useAuth();
  return (
    <div className="py-20 text-center">
      <h1 className="mb-2 text-2xl font-semibold">Page not found</h1>
      <Link className="text-blue-700 underline" to={token ? '/' : '/login'}>{token ? 'Go to dashboard' : 'Go to sign in'}</Link>
    </div>
  );
}
