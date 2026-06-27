export type SubscriptionPlan = "free" | "basic" | "premium";
export type UserRole = "user" | "admin";
export type MatchStatus = "scheduled" | "live" | "ended";
export type AccessTier = "free" | "basic" | "premium" | "ppv";

export interface User {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  subscription_plan: SubscriptionPlan;
  is_active: boolean;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Match {
  id: number;
  title: string;
  sport: string;
  competition: string;
  home_team: string;
  away_team: string;
  home_logo: string;
  away_logo: string;
  thumbnail_url: string;
  description: string;
  start_time: string;
  status: MatchStatus;
  access_tier: AccessTier;
  ppv_price: number;
  home_score: number;
  away_score: number;
  viewer_count: number;
  created_at: string;
}

export interface MatchPlayback {
  match_id: number;
  stream_url: string;
  status: MatchStatus;
  access_granted: boolean;
  reason: string;
}

export interface ChatMessage {
  id: number;
  match_id: number;
  username: string;
  content: string;
  created_at: string;
}

export interface AnalyticsOverview {
  total_users: number;
  active_subscriptions: number;
  live_matches: number;
  total_matches: number;
  total_viewers: number;
  revenue_total: number;
  revenue_by_plan: Record<string, number>;
}

export interface StreamKey {
  match_id: number;
  stream_key: string;
  rtmp_ingest_url: string;
  publish_url: string;
  playback_url: string;
}
