"use client";

import { create } from "zustand";
import { api, getToken, setToken } from "./api";
import type { AuthResponse, User } from "./types";

interface AuthState {
  user: User | null;
  loading: boolean;
  hydrate: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (
    username: string,
    email: string,
    password: string
  ) => Promise<void>;
  logout: () => void;
  setUser: (user: User | null) => void;
}

export const useAuth = create<AuthState>((set) => ({
  user: null,
  loading: true,
  hydrate: async () => {
    const token = getToken();
    if (!token) {
      set({ user: null, loading: false });
      return;
    }
    try {
      const user = await api.me();
      set({ user, loading: false });
    } catch {
      setToken(null);
      set({ user: null, loading: false });
    }
  },
  login: async (email, password) => {
    const res: AuthResponse = await api.login({ email, password });
    setToken(res.access_token);
    set({ user: res.user });
  },
  register: async (username, email, password) => {
    const res: AuthResponse = await api.register({ username, email, password });
    setToken(res.access_token);
    set({ user: res.user });
  },
  logout: () => {
    setToken(null);
    set({ user: null });
  },
  setUser: (user) => set({ user }),
}));
