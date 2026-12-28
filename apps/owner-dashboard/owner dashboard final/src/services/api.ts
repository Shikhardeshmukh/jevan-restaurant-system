export const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
const TOKEN_KEY = 'jevan_owner_token';
const REFRESH_KEY = 'jevan_owner_refresh';

export function getToken(): string {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function getRefreshToken(): string {
  return localStorage.getItem(REFRESH_KEY) || '';
}

export function setToken(token: string, refreshToken?: string): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
  if (refreshToken !== undefined) {
    if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
    else localStorage.removeItem(REFRESH_KEY);
  }
}

export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem('jevan.auth.session');
}

export async function apiRequest<T = any>(path: string, options: RequestInit = {}, retried = false): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (res.status === 401 && !retried && !path.startsWith('/api/auth/login') && !path.startsWith('/api/auth/refresh')) {
    const rt = getRefreshToken();
    if (rt) {
      const r = await fetch(`${API_BASE}/api/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: rt }),
      });
      if (r.ok) {
        const refreshed = await r.json();
        setToken(refreshed.token, refreshed.refreshToken);
        return apiRequest<T>(path, options, true);
      }
    }
    clearSession();
    window.dispatchEvent(new Event('jevan:owner-logout'));
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `API error (${res.status})`);
  }
  return data as T;
}
