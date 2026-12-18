import { createContext, useContext, useEffect, useState } from 'react';
import { apiClient, getClientCode, setApiAuth } from '../api/axiosClient';
import { captureClientCodeFromUrl } from '../utils/clientCode';
import { useTheme } from './ThemeContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { setTheme } = useTheme();
  const [user, setUser] = useState(() => {
    const raw = sessionStorage.getItem('fida_user');
    return raw ? JSON.parse(raw) : null;
  });
  const [accessToken, setAccessToken] = useState(() => sessionStorage.getItem('fida_token'));
  const [permissions, setPermissions] = useState([]);
  const [clientCode, setClientCode] = useState(() => captureClientCodeFromUrl() || getClientCode());
  const [branding, setBranding] = useState({
    clientCode: getClientCode(),
    clientName: 'FIDA Task Manager',
    customerLogo: '/logos/taskman-logo.svg',
    defaultTheme: 'light',
  });

  const fetchMyPermissions = async () => {
    try {
      const { data } = await apiClient.get('/rights/me');
      setPermissions(Array.isArray(data) ? data : []);
    } catch {
      setPermissions([]);
    }
  };

  useEffect(() => {
    if (accessToken) {
      setApiAuth(accessToken, clientCode);
      fetchMyPermissions();
    } else {
      setPermissions([]);
    }
  }, [accessToken, clientCode]);

  useEffect(() => {
    const onExpired = () => {
      setUser(null);
      setAccessToken(null);
      sessionStorage.removeItem('fida_user');
      sessionStorage.removeItem('fida_token');
    };
    const onRefreshed = (e) => {
      if (e.detail) setAccessToken(e.detail);
    };
    window.addEventListener('fida:session-expired', onExpired);
    window.addEventListener('fida:token-refreshed', onRefreshed);
    return () => {
      window.removeEventListener('fida:session-expired', onExpired);
      window.removeEventListener('fida:token-refreshed', onRefreshed);
    };
  }, []);

  const fetchBranding = async (code, tokenOverride = accessToken) => {
    const clean = (code || '').trim().toUpperCase();
    if (!clean) return null;
    try {
      const { data } = await apiClient.get(`/tenant/branding/${encodeURIComponent(clean)}`);
      setBranding(data);
      setClientCode(data.clientCode);
      setApiAuth(tokenOverride ?? sessionStorage.getItem('fida_token'), data.clientCode);
      return data;
    } catch {
      return null;
    }
  };

  useEffect(() => {
    if (clientCode) {
      fetchBranding(clientCode);
    }
  }, [clientCode]);

  const login = async (username, password, selectedClientCode) => {
    const targetCode = (selectedClientCode || clientCode || '').trim().toUpperCase();
    if (!targetCode) {
      throw new Error('Client code is missing. Open the portal using ?clientCode=YOUR_CODE in the URL.');
    }
    setApiAuth(null, targetCode);
    const { data } = await apiClient.post('/auth/login', { username, password });
    setApiAuth(data.accessToken, data.clientCode);
    setAccessToken(data.accessToken);
    setClientCode(data.clientCode);
    setUser(data.user);
    sessionStorage.setItem('fida_token', data.accessToken);
    sessionStorage.setItem('fida_user', JSON.stringify(data.user));
    if (data.user?.themePreference) {
      setTheme(data.user.themePreference, false);
    }
    await fetchBranding(data.clientCode, data.accessToken);
    return data;
  };

  const logout = async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Proceed with local sign-out
    }
    setApiAuth(null);
    setAccessToken(null);
    setUser(null);
    sessionStorage.removeItem('fida_token');
    sessionStorage.removeItem('fida_user');
  };

  const isAdmin = user?.roleName === 'SuperAdmin' || user?.roleName === 'Admin';
  const hasPermission = (code) => {
    if (!code) return true;
    if (user?.roleName === 'SuperAdmin') return true;
    return permissions.includes(code);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        clientCode,
        branding,
        permissions,
        hasPermission,
        refreshPermissions: fetchMyPermissions,
        isAuthenticated: Boolean(user && accessToken),
        isAdmin,
        login,
        logout,
        fetchBranding,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
