// SafeSpace 2026 User Authentication State Manager

const USER_TOKEN_KEY = 'safespace_user_token';
const USER_REFRESH_TOKEN_KEY = 'safespace_user_refresh_token';
const USER_DATA_KEY = 'safespace_user_data';

export interface UserSessionData {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role?: string;
}

export const getUserToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(USER_TOKEN_KEY);
};

export const getUserRefreshToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(USER_REFRESH_TOKEN_KEY);
};

export const getUserData = (): UserSessionData | null => {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(USER_DATA_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export const setUserSession = (
  accessToken: string,
  refreshToken?: string,
  userData?: UserSessionData
): void => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(USER_TOKEN_KEY, accessToken);
  if (refreshToken) {
    localStorage.setItem(USER_REFRESH_TOKEN_KEY, refreshToken);
  }
  if (userData) {
    localStorage.setItem(USER_DATA_KEY, JSON.stringify(userData));
  }
};

export const setUserData = (userData: UserSessionData): void => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(USER_DATA_KEY, JSON.stringify(userData));
};

export const clearUserSession = (): void => {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(USER_TOKEN_KEY);
  localStorage.removeItem(USER_REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_DATA_KEY);
};

export const isUserAuthenticated = (): boolean => {
  return Boolean(getUserToken());
};
