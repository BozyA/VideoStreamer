import type {
  AnalyticsOverview,
  AuthResponse,
  ChatMessage,
  Match,
  MatchPlayback,
  StreamKey,
  User,
} from "./types";

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
export const WS_URL =
  process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000";

const TOKEN_KEY = "sportslive_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) window.localStorage.setItem(TOKEN_KEY, token);
  else window.localStorage.removeItem(TOKEN_KEY);
}

class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = body.detail || detail;
    } catch {
      /* ignore */
    }
    throw new ApiError(res.status, detail);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  // Auth
  register: (data: { username: string; email: string; password: string }) =>
    request<AuthResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  login: (data: { email: string; password: string }) =>
    request<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  me: () => request<User>("/api/auth/me"),

  // Matches
  listMatches: (params?: { status?: string; sport?: string }) => {
    const q = new URLSearchParams();
    if (params?.status) q.set("status", params.status);
    if (params?.sport) q.set("sport", params.sport);
    const qs = q.toString();
    return request<Match[]>(`/api/matches${qs ? `?${qs}` : ""}`);
  },
  liveMatches: () => request<Match[]>("/api/matches/live"),
  getMatch: (id: number) => request<Match>(`/api/matches/${id}`),
  getPlayback: (id: number) =>
    request<MatchPlayback>(`/api/matches/${id}/playback`),

  // Chat
  chatHistory: (matchId: number) =>
    request<ChatMessage[]>(`/api/chat/${matchId}/history`),

  // Subscriptions / payments
  subscribe: (plan: string, provider = "mock") =>
    request("/api/subscriptions/subscribe", {
      method: "POST",
      body: JSON.stringify({ plan, provider }),
    }),
  buyPpv: (matchId: number, provider = "mock") =>
    request("/api/subscriptions/ppv", {
      method: "POST",
      body: JSON.stringify({ match_id: matchId, provider }),
    }),

  // Admin
  adminAnalytics: () => request<AnalyticsOverview>("/api/admin/analytics"),
  adminUsers: () => request<User[]>("/api/admin/users"),
  adminCreateMatch: (data: Partial<Match>) =>
    request<Match>("/api/admin/matches", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  adminGoLive: (id: number) =>
    request<Match>(`/api/admin/matches/${id}/go-live`, { method: "POST" }),
  adminEnd: (id: number) =>
    request<Match>(`/api/admin/matches/${id}/end`, { method: "POST" }),
  adminStreamKey: (id: number) =>
    request<StreamKey>(`/api/admin/matches/${id}/stream-key`),
};

export { ApiError };
