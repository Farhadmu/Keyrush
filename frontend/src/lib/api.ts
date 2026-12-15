const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export interface UserSession {
  id: string;
  username: string;
  email: string;
  roles: string[];
  country: string;
  university?: string;
  avatarUrl?: string;
  accessToken: string;
  refreshToken?: string;
  isEmailVerified?: boolean;
}

export const getAuthToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('keyrush_token');
};

export const getRefreshToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('keyrush_refresh_token');
};

export const getCurrentUser = (): UserSession | null => {
  if (typeof window === 'undefined') return null;
  const user = localStorage.getItem('keyrush_user');
  return user ? JSON.parse(user) : null;
};

export const setAuthSession = (user: any, token: string, refreshToken?: string) => {
  if (typeof window === 'undefined') return;
  localStorage.setItem('keyrush_token', token);
  if (refreshToken) {
    localStorage.setItem('keyrush_refresh_token', refreshToken);
  }
  localStorage.setItem(
    'keyrush_user',
    JSON.stringify({ ...user, accessToken: token }),
  );
  window.dispatchEvent(new CustomEvent('keyrush:auth-refreshed'));
};

export const clearAuthSession = () => {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('keyrush_token');
  localStorage.removeItem('keyrush_refresh_token');
  localStorage.removeItem('keyrush_user');
  window.dispatchEvent(new CustomEvent('keyrush:auth-cleared'));
};

export const isTokenExpiringSoon = (token?: string | null, bufferSeconds: number = 60): boolean => {
  if (!token) return true;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (!payload?.exp) return false;
    return payload.exp * 1000 <= Date.now() + bufferSeconds * 1000;
  } catch {
    return true;
  }
};

let refreshPromise: Promise<string | null> | null = null;

export const refreshAccessToken = async (): Promise<string | null> => {
  if (typeof window === 'undefined') return null;
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const refreshToken = getRefreshToken();
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(refreshToken ? { refreshToken } : {}),
      });

      if (!res.ok) {
        clearAuthSession();
        return null;
      }

      const data = await res.json();
      if (!data?.accessToken) {
        clearAuthSession();
        return null;
      }

      const existingUser = getCurrentUser();
      if (existingUser) {
        setAuthSession(existingUser, data.accessToken, data.refreshToken);
      } else {
        localStorage.setItem('keyrush_token', data.accessToken);
        if (data.refreshToken) {
          localStorage.setItem('keyrush_refresh_token', data.refreshToken);
        }
        window.dispatchEvent(new CustomEvent('keyrush:auth-refreshed'));
      }
      return data.accessToken;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
};

async function apiFetch(endpoint: string, options: RequestInit = {}, _retried = false): Promise<any> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as any),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    credentials: 'include',
    headers,
  });

  const isAuthBypass =
    endpoint.startsWith('/auth/login') ||
    endpoint.startsWith('/auth/register') ||
    endpoint.startsWith('/auth/refresh');

  if (res.status === 401 && !_retried && !isAuthBypass && typeof window !== 'undefined') {
    const newToken = await refreshAccessToken();
    if (newToken) {
      return apiFetch(endpoint, options, true);
    }
    clearAuthSession();
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || 'API request failed');
  }
  return data;
}

export const api = {
  // Auth
  register: (payload: any) => apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload: any) => apiFetch('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  refresh: (refreshToken?: string) => apiFetch('/auth/refresh', { method: 'POST', body: JSON.stringify({ refreshToken }) }),
  logout: () => apiFetch('/auth/logout', { method: 'POST' }),
  logoutAll: () => apiFetch('/auth/logout-all', { method: 'POST' }),
  me: () => apiFetch('/auth/me'),
  getSessions: () => apiFetch('/auth/sessions'),
  revokeSession: (id: string) => apiFetch(`/auth/sessions/${id}`, { method: 'DELETE' }),
  verifyEmail: (token: string) => apiFetch('/auth/verify-email', { method: 'POST', body: JSON.stringify({ token }) }),
  resendVerification: () => apiFetch('/auth/resend-verification', { method: 'POST' }),
  forgotPassword: (email: string) => apiFetch('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (payload: any) => apiFetch('/auth/reset-password', { method: 'POST', body: JSON.stringify(payload) }),
  setup2Fa: () => apiFetch('/auth/2fa/setup', { method: 'POST' }),
  enable2Fa: (code: string) => apiFetch('/auth/2fa/enable', { method: 'POST', body: JSON.stringify({ code }) }),
  disable2Fa: (password: string) => apiFetch('/auth/2fa/disable', { method: 'POST', body: JSON.stringify({ password }) }),

  // User & Profile
  getProfile: (username: string) => apiFetch(`/users/profile/${username}`),
  getMyDashboard: () => apiFetch('/users/me/dashboard'),
  updateProfile: (payload: any) => apiFetch('/users/profile', { method: 'PATCH', body: JSON.stringify(payload) }),
  updateCar: (carId: string) => apiFetch('/users/car', { method: 'PATCH', body: JSON.stringify({ carId }) }),
  deleteMyAccount: (password: string) =>
    apiFetch('/users/me', { method: 'DELETE', body: JSON.stringify({ password }) }),

  // Admin
  getAdminUsers: (params: { search?: string; role?: string; status?: string; page?: number; limit?: number } = {}) => {
    const qs = new URLSearchParams();
    if (params.search) qs.append('search', params.search);
    if (params.role) qs.append('role', params.role);
    if (params.status) qs.append('status', params.status);
    if (params.page) qs.append('page', String(params.page));
    if (params.limit) qs.append('limit', String(params.limit));
    return apiFetch(`/users/admin/all?${qs.toString()}`);
  },
  updateUserStatus: (id: string, status: string) =>
    apiFetch(`/users/admin/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  updateUserRoles: (id: string, roles: string[]) =>
    apiFetch(`/users/admin/${id}/roles`, { method: 'PATCH', body: JSON.stringify({ roles }) }),
  deleteUserAdmin: (id: string, blockEmail: boolean = false, reason?: string) =>
    apiFetch(`/users/admin/${id}?blockEmail=${blockEmail ? 'true' : 'false'}`, {
      method: 'DELETE',
      body: JSON.stringify({ blockEmail, reason }),
    }),
  getBlockedEmailsAdmin: () => apiFetch('/users/admin/blocked-emails'),
  blockEmailAdmin: (email: string, reason?: string) =>
    apiFetch('/users/admin/block-email', { method: 'POST', body: JSON.stringify({ email, reason }) }),
  unblockEmailAdmin: (email: string) =>
    apiFetch(`/users/admin/blocked-emails/${encodeURIComponent(email)}`, { method: 'DELETE' }),

  // Typing & Practice
  getRandomPassage: (language: string = 'EN', difficulty?: string, wordCount?: number) =>
    apiFetch(`/typing/passages/random?language=${language}${difficulty ? `&difficulty=${difficulty}` : ''}${wordCount ? `&wordCount=${wordCount}` : ''}`),
  getAllPassages: (language?: string) =>
    apiFetch(`/typing/passages${language ? `?language=${language}` : ''}`),
  recordPractice: (payload: any) =>
    apiFetch('/typing/practice/record', { method: 'POST', body: JSON.stringify(payload) }),
  getPracticeHistory: (limit: number = 20) =>
    apiFetch(`/typing/practice/history?limit=${limit}`),
  getUserWeaknesses: () =>
    apiFetch('/typing/practice/weaknesses'),

  // Racing & Results
  getCars: () => apiFetch('/racing/cars'),
  getCar: (id: string) => apiFetch(`/racing/cars/${id}`),
  getMyGarage: () => apiFetch('/racing/my-garage'),
  getCustomization: (carId: string) => apiFetch(`/racing/customization/${carId}`),
  saveCustomization: (carId: string, options: any) =>
    apiFetch(`/racing/customization/${carId}`, { method: 'POST', body: JSON.stringify(options) }),
  getRecentResults: (limit: number = 20) => apiFetch(`/racing/results/recent?limit=${limit}`),
  getResultById: (id: string) => apiFetch(`/racing/results/${id}`),
  getUserRaceHistory: (limit: number = 20) => apiFetch(`/racing/history?limit=${limit}`),

  // Multiplayer
  getMyRooms: () => apiFetch('/multiplayer/rooms'),
  getPublicRooms: () => apiFetch('/multiplayer/rooms'),
  getRoomQuota: () => apiFetch('/multiplayer/quota'),
  getRoom: (id: string) => apiFetch(`/multiplayer/rooms/${encodeURIComponent(id)}`),
  getRoomResults: (id: string) => apiFetch(`/multiplayer/rooms/${encodeURIComponent(id)}/results`),
  searchOnlinePlayers: (query: string = '', roomId?: string) =>
    apiFetch(`/multiplayer/online-players?q=${encodeURIComponent(query)}${roomId ? `&roomId=${encodeURIComponent(roomId)}` : ''}`),
  createRoom: (payload: any) => apiFetch('/multiplayer/rooms', { method: 'POST', body: JSON.stringify(payload) }),
  leaveRoomHttp: (id: string) => apiFetch(`/multiplayer/rooms/${encodeURIComponent(id)}/leave`, { method: 'POST' }),
  deleteRoom: (id: string) => apiFetch(`/multiplayer/rooms/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  updateRoomSettings: (id: string, payload: any) =>
    apiFetch(`/multiplayer/rooms/${encodeURIComponent(id)}/settings`, { method: 'PATCH', body: JSON.stringify(payload) }),

  // Leaderboard
  getGlobalLeaderboard: (limit: number = 20) => apiFetch(`/leaderboards/global?limit=${limit}`),
  getRankedLeaderboard: (limit: number = 20) => apiFetch(`/leaderboards/ranked?limit=${limit}`),
  getCountryLeaderboard: (country: string = 'BD', limit: number = 50) =>
    apiFetch(`/leaderboards/country?country=${country}&limit=${limit}`),

  // AI & Intelligent Features
  getAiCoaching: (history: any[]) => apiFetch('/ai/coaching', { method: 'POST', body: JSON.stringify({ history }) }),
  getAiWeaknesses: (keyMissMap: Record<string, number>) =>
    apiFetch('/ai/weaknesses', { method: 'POST', body: JSON.stringify({ keyMissMap }) }),
  getAiPracticePlan: (level: number = 1, avgWpm: number = 50) =>
    apiFetch(`/ai/practice-plan?level=${level}&avgWpm=${avgWpm}`),
  generateAiPassage: (payload: { language?: string; difficulty?: string; topic?: string }) =>
    apiFetch('/ai/generate-passage', { method: 'POST', body: JSON.stringify(payload) }),

  // Economy & Battle Pass
  getBattlePass: () => apiFetch('/economy/battle-pass'),
  claimBattlePassTier: (tierLevel: number) =>
    apiFetch('/economy/battle-pass/claim', { method: 'POST', body: JSON.stringify({ tierLevel }) }),
  upgradeBattlePassSandbox: (provider: string = 'STRIPE_SANDBOX') =>
    apiFetch('/economy/sandbox-upgrade', { method: 'POST', body: JSON.stringify({ provider }) }),

  // System & Oversight
  getHealth: () => apiFetch('/health'),
  getAuditLogs: (limit: number = 50, skip: number = 0) =>
    apiFetch(`/audit/logs?limit=${limit}&skip=${skip}`),
};
