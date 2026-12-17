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

apiClient.interceptors.request.use((config) => {
  if (inMemoryAccessToken) {
    config.headers.Authorization = `Bearer ${inMemoryAccessToken}`;
  }
  const code = getClientCode();
  if (code) {
    config.headers['x-client-code'] = code;
  }
  return config;
});

let isRefreshing = false;
let pendingQueue = [];

const flushQueue = (error, token = null) => {
  pendingQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token)));
  pendingQueue = [];
};

apiClient.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry && !original.url?.includes('/auth/')) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          pendingQueue.push({ resolve, reject });
        }).then((newToken) => {
          original.headers.Authorization = `Bearer ${newToken}`;
          return apiClient(original);
        });
      }

      original._retry = true;
      isRefreshing = true;

      try {
        const code = getClientCode();
        const { data } = await axios.post(
          `${API_BASE}/auth/refresh`,
          {},
          { withCredentials: true, headers: code ? { 'x-client-code': code } : {} }
        );
        setApiAuth(data.accessToken, data.clientCode);
        window.dispatchEvent(new CustomEvent('fida:token-refreshed', { detail: data.accessToken }));
        flushQueue(null, data.accessToken);
        original.headers.Authorization = `Bearer ${data.accessToken}`;
        return apiClient(original);
      } catch (refreshErr) {
        flushQueue(refreshErr, null);
        setApiAuth(null);
        window.dispatchEvent(new Event('fida:session-expired'));
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(error);
  }
);
