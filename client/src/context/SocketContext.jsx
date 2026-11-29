import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import { API_BASE } from '../api/api';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user, token } = useAuth();
  const [socket, setSocket] = useState(null);
  const [status, setStatus] = useState('disconnected');

  useEffect(() => {
    if (!user || !token) {
      setSocket(null);
      setStatus('disconnected');
      return undefined;
    }

    let active = true;
    setStatus('connecting');
    const preferPolling = !API_BASE && window.location.hostname.endsWith('.vercel.app');
    const connection = io(API_BASE || undefined, {
      auth: { token },
      withCredentials: true,
      transports: preferPolling ? ['polling', 'websocket'] : ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 900,
      reconnectionDelayMax: 6000,
      timeout: 12000,
    });

    const handleConnect = () => {
      if (active) setStatus('connected');
    };
    const handleDisconnect = () => {
      if (active) setStatus('disconnected');
    };
    const handleConnectError = () => {
      if (active) setStatus('reconnecting');
    };
    const handleReconnectAttempt = () => {
      if (active) setStatus('reconnecting');
    };

    connection.on('connect', handleConnect);
    connection.on('disconnect', handleDisconnect);
    connection.on('connect_error', handleConnectError);
    connection.io.on('reconnect_attempt', handleReconnectAttempt);

    setSocket(connection);

    return () => {
      active = false;
      connection.off('connect', handleConnect);
      connection.off('disconnect', handleDisconnect);
      connection.off('connect_error', handleConnectError);
      connection.io.off('reconnect_attempt', handleReconnectAttempt);
      connection.disconnect();
      setSocket(null);
      setStatus('disconnected');
    };
  }, [user, token]);

  const value = useMemo(() => ({ socket, status }), [socket, status]);
  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (!context) throw new Error('useSocket must be used within SocketProvider');
  return context;
}
