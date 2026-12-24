import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import { useAuth } from './AuthContext';
import { STATUS } from '../utils/statusConfig';

const SocketContext = createContext();
export const useLive = () => useContext(SocketContext);

const isTokenExpired = (token) => {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now();
  } catch {
    return false;
  }
};

export function SocketProvider({ children }) {
  const { token, logout } = useAuth();
  const [connection, setConnection] = useState('Offline');
  // Pages refetch whenever version changes, which keeps filters and pagination correct.
  const [version, setVersion] = useState(0);
  const [highlightedId, setHighlightedId] = useState(null);
  const refreshTimer = useRef(null);
  const highlightTimer = useRef(null);

  // Coalesce back-to-back local + socket events into a single refetch.
  const refresh = useCallback(() => {
    if (refreshTimer.current) return;
    refreshTimer.current = setTimeout(() => {
      refreshTimer.current = null;
      setVersion((v) => v + 1);
    }, 50);
  }, []);

  const flashItem = useCallback((id) => {
    setHighlightedId(id);
    clearTimeout(highlightTimer.current);
    highlightTimer.current = setTimeout(() => setHighlightedId(null), 2000);
  }, []);

  useEffect(() => {
    if (!token) return;
    const socket = io({ auth: { token } });
    socket.on('connect', () => { setConnection('Live'); refresh(); });
    socket.on('disconnect', (reason) => {
      if (reason === 'io server disconnect') {
        if (isTokenExpired(token)) {
          logout();
          return;
        }
        setConnection('Reconnecting');
        socket.connect();
      } else {
        setConnection(navigator.onLine ? 'Reconnecting' : 'Offline');
      }
    });
    socket.on('connect_error', (err) => {
      if (err.message === 'UNAUTHORIZED') logout();
      else setConnection(navigator.onLine ? 'Reconnecting' : 'Offline');
    });
    socket.on('equipment:created', refresh);
    socket.on('equipment:deleted', refresh);
    socket.on('equipment:updated', ({ equipment, statusChanged }) => {
      refresh();
      flashItem(equipment._id);
      if (statusChanged && STATUS[equipment.status]) {
        toast(`${equipment.name} is now ${STATUS[equipment.status].label}`, { id: equipment._id });
      }
    });
    const offline = () => setConnection('Offline');
    const online = () => {
      setConnection(socket.connected ? 'Live' : 'Reconnecting');
      if (!socket.connected) socket.connect();
    };
    window.addEventListener('offline', offline);
    window.addEventListener('online', online);
    return () => {
      window.removeEventListener('offline', offline);
      window.removeEventListener('online', online);
      clearTimeout(refreshTimer.current);
      clearTimeout(highlightTimer.current);
      refreshTimer.current = null;
      highlightTimer.current = null;
      socket.removeAllListeners();
      socket.disconnect();
      setConnection('Offline');
    };
  }, [token, refresh, flashItem]);

  return (
    <SocketContext.Provider value={{ connection, version, refresh, highlightedId }}>
      {children}
    </SocketContext.Provider>
  );
}
