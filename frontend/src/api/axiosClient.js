import axios from 'axios';
import { captureClientCodeFromUrl, getStoredClientCode, setStoredClientCode } from '../utils/clientCode';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

let inMemoryAccessToken = sessionStorage.getItem('fida_token') || null;
let inMemoryClientCode = captureClientCodeFromUrl();

export const getTokenExpiryMs = (token) => {
  if (!token) return 0;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return 0;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64));
    return payload.exp ? payload.exp * 1000 : 0;
  } catch {
    return 0;
  }
};

export const isJwtExpired = (token, bufferSeconds = 30) => {
  const expMs = getTokenExpiryMs(token);
  if (!expMs) return true;
  return Date.now() >= expMs - bufferSeconds * 1000;
};

export const setApiAuth = (token, clientCode) => {
  inMemoryAccessToken = token;
  if (token) {
    sessionStorage.setItem('fida_token', token);
  } else {
    sessionStorage.removeItem('fida_token');
  }
  if (clientCode) {
    inMemoryClientCode = setStoredClientCode(clientCode);
  }
};

export const getClientCode = () => inMemoryClientCode || getStoredClientCode();

let refreshPromise = null;

export const refreshAccessToken = async () => {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const code = getClientCode();
      const { data } = await axios.post(
        `${API_BASE}/auth/refresh`,
        {},
        { withCredentials: true, headers: code ? { 'x-client-code': code } : {} }
      );
      setApiAuth(data.accessToken, data.clientCode);
      window.dispatchEvent(new CustomEvent('fida:token-refreshed', { detail: data.accessToken }));
      return data.accessToken;
    } catch (err) {
      setApiAuth(null);
      window.dispatchEvent(new Event('fida:session-expired'));
      throw err;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
};

apiClient.interceptors.request.use(async (config) => {
  const isAuthEndpoint = config.url?.includes('/auth/') || config.url?.includes('/tenant/branding/');
  if (!isAuthEndpoint && inMemoryAccessToken && isJwtExpired(inMemoryAccessToken, 20)) {
    try {
      await refreshAccessToken();
    } catch {
      // Let request fail or session-expired redirect handle it
    }
  }

  if (inMemoryAccessToken) {
    config.headers.Authorization = `Bearer ${inMemoryAccessToken}`;
  }
  const code = getClientCode();
  if (code) {
    config.headers['x-client-code'] = code;
  }
  return config;
});

apiClient.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original?._retry && !original?.url?.includes('/auth/')) {
      original._retry = true;
      try {
        const newToken = await refreshAccessToken();
        original.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(original);
      } catch (refreshErr) {
        return Promise.reject(refreshErr);
      }
    }
    return Promise.reject(error);
  }
);
