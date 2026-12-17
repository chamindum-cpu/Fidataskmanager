import { createContext, useContext, useEffect, useState } from 'react';
import * as signalR from '@microsoft/signalr';
import toast from 'react-hot-toast';
import { useAuth } from './AuthContext';
import { apiClient } from '../api/axiosClient';

const SignalRContext = createContext(null);

export function SignalRProvider({ children }) {
  const { isAuthenticated, accessToken, clientCode } = useAuth();
  const [notifications, setNotifications] = useState([]);

  const loadNotifications = async () => {
    if (!isAuthenticated) return;
    try {
      const { data } = await apiClient.get('/notifications');
      setNotifications(data || []);
    } catch {
      // Ignore transient errors
    }
  };

  useEffect(() => {
    if (!isAuthenticated || !accessToken) {
      setNotifications([]);
      return;
    }

    loadNotifications();

    const hubUrl = import.meta.env.VITE_HUB_URL || '/hubs/notifications';
    const connection = new signalR.HubConnectionBuilder()
      .withUrl(`${hubUrl}?clientCode=${encodeURIComponent(clientCode)}`, {
        accessTokenFactory: () => accessToken,
      })
      .withAutomaticReconnect()
      .build();

    connection.on('ReceiveNotification', (note) => {
      setNotifications((prev) => [note, ...prev]);
      toast(note.title || 'New notification', { icon: '🔔' });
    });

    connection.start().catch(() => {
      // Graceful fallback if SignalR hub is offline
    });

    return () => {
      connection.stop();
    };
  }, [isAuthenticated, accessToken, clientCode]);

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
