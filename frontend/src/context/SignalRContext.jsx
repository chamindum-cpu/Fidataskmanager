import { createContext, useContext, useEffect, useRef, useState } from 'react';
import * as signalR from '@microsoft/signalr';
import toast from 'react-hot-toast';
import { useAuth } from './AuthContext';
import { apiClient, isJwtExpired, refreshAccessToken } from '../api/axiosClient';

const SignalRContext = createContext(null);

export function SignalRProvider({ children }) {
  const { isAuthenticated, authReady, accessToken, clientCode } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const tokenRef = useRef(accessToken);
  tokenRef.current = accessToken;

  const loadNotifications = async () => {
    if (!isAuthenticated || !authReady || !tokenRef.current) return;
    try {
      const { data } = await apiClient.get('/notifications');
      setNotifications(data || []);
    } catch {
      // Ignore transient errors
    }
  };

  useEffect(() => {
    if (!isAuthenticated || !authReady || !tokenRef.current || !clientCode) {
      setNotifications([]);
      return;
    }

    let cancelled = false;
    let connection = null;

    // Slight debounce prevents React 18 StrictMode double-mount from starting
    // and immediately aborting a duplicate /negotiate handshake.
    const startTimer = setTimeout(() => {
      if (cancelled) return;

      loadNotifications();

      const hubUrl = import.meta.env.VITE_HUB_URL || '/hubs/notifications';
      connection = new signalR.HubConnectionBuilder()
        .withUrl(`${hubUrl}?clientCode=${encodeURIComponent(clientCode)}`, {
          accessTokenFactory: async () => {
            if (tokenRef.current && isJwtExpired(tokenRef.current, 20)) {
              try {
                const fresh = await refreshAccessToken();
                tokenRef.current = fresh;
                return fresh;
              } catch {
                return '';
              }
            }
            return tokenRef.current || '';
          },
        })
        .withAutomaticReconnect()
        .configureLogging(signalR.LogLevel.None)
        .build();

      connection.on('ReceiveNotification', (note) => {
        setNotifications((prev) => [note, ...prev]);
        toast(note.title || 'New notification', { icon: '🔔' });
      });

      connection.start().catch(() => {
        // Graceful fallback if SignalR hub is temporarily unreachable
      });
    }, 80);

    return () => {
      cancelled = true;
      clearTimeout(startTimer);
      if (connection && connection.state !== signalR.HubConnectionState.Disconnected) {
        connection.stop().catch(() => {});
      }
    };
  }, [isAuthenticated, authReady, clientCode]); // eslint-disable-line react-hooks/exhaustive-deps

  const markAsRead = async (id) => {
    await apiClient.patch(`/notifications/${id}/read`);
    setNotifications((prev) => prev.map((n) => (n.notificationId === id ? { ...n, isRead: true } : n)));
  };

  const markAllRead = async () => {
    await apiClient.patch('/notifications/read-all');
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <SignalRContext.Provider value={{ notifications, unreadCount, markAsRead, markAllRead, refresh: loadNotifications }}>
      {children}
    </SignalRContext.Provider>
  );
}

export const useNotifications = () => useContext(SignalRContext);
