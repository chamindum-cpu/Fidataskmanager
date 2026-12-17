const STORAGE_KEY = 'clientCode';

function getCookie(name) {
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2]) : null;
}

export function setStoredClientCode(code) {
  if (!code) return null;
  const clean = code.trim().toUpperCase();
  const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toUTCString();
  document.cookie = `${STORAGE_KEY}=${encodeURIComponent(clean)};expires=${expires};path=/;SameSite=Lax`;
  localStorage.setItem(STORAGE_KEY, clean);
  return clean;
}

export function captureClientCodeFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const fromUrl = params.get('clientCode') || params.get('client');
  if (fromUrl && fromUrl.trim()) {
    const clean = setStoredClientCode(fromUrl);
    // Clean the query parameter from the address bar (same pattern as Sales Funnel)
    params.delete('clientCode');
    params.delete('client');
    const remaining = params.toString();
    const nextUrl = remaining ? `${window.location.pathname}?${remaining}` : window.location.pathname;
    window.history.replaceState({}, document.title, nextUrl);
    return clean;
  }
  return getStoredClientCode();
}

export function getStoredClientCode() {
  return (localStorage.getItem(STORAGE_KEY) || getCookie(STORAGE_KEY) || '').trim().toUpperCase();
}
