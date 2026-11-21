// SafeSpace 2026 Admin Authentication Helper

const ADMIN_TOKEN_KEY = 'safespace_admin_token';
const ADMIN_SESSION_EXPIRES_KEY = 'safespace_admin_expires';

export interface AdminAuthSession {
  token: string;
  expiresAt?: string;
}

export const getAdminToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(ADMIN_TOKEN_KEY);
};

export const setAdminSession = (token: string, expiresAt?: string): void => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(ADMIN_TOKEN_KEY, token);
  if (expiresAt) {
    localStorage.setItem(ADMIN_SESSION_EXPIRES_KEY, expiresAt);
  }
};

export const clearAdminSession = (): void => {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(ADMIN_TOKEN_KEY);
  localStorage.removeItem(ADMIN_SESSION_EXPIRES_KEY);
};

export const isAdminAuthenticated = (): boolean => {
  const token = getAdminToken();
  if (!token) return false;

  const expiresStr = typeof window !== 'undefined' ? localStorage.getItem(ADMIN_SESSION_EXPIRES_KEY) : null;
  if (expiresStr) {
    const expiresDate = new Date(expiresStr);
    if (new Date() > expiresDate) {
      clearAdminSession();
      return false;
    }
  }

  return true;
};
