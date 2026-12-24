import { createContext, useContext, useEffect, useState } from 'react';
import api, { tokenStore } from '../api/axiosClient';

const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(tokenStore.get());
  const [user, setUser] = useState(null);

  const logout = () => { tokenStore.clear(); setToken(null); setUser(null); };
  const login = async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    tokenStore.set(data.data.token);
    setUser(data.data.user);
    setToken(data.data.token);
  };

  useEffect(() => {
    window.addEventListener('session-expired', logout);
    if (tokenStore.get()) api.get('/auth/me').then((r) => setUser(r.data.data)).catch(() => {});
    return () => window.removeEventListener('session-expired', logout);
  }, []);

  return <AuthContext.Provider value={{ token, user, login, logout }}>{children}</AuthContext.Provider>;
}
