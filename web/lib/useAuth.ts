'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: 'fan' | 'admin';
}

const TOKEN_KEY = 'kb:token';
const USER_KEY = 'kb:user';

interface AuthResponse {
  token: string;
  user: AuthUser;
}

export function useAuth() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const savedToken = localStorage.getItem(TOKEN_KEY);
    const savedUser = localStorage.getItem(USER_KEY);
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser) as AuthUser);
      } catch {
        /* ignore corrupt cache */
      }
    }
    if (!savedToken) {
      setReady(true);
      return;
    }
    setToken(savedToken);
    api<{ user: AuthUser }>('/api/auth/me', {}, savedToken)
      .then((res) => persist(res.user, savedToken))
      .catch(() => logout())
      .finally(() => setReady(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function persist(nextUser: AuthUser, nextToken: string) {
    localStorage.setItem(TOKEN_KEY, nextToken);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }

  const login = useCallback(async (email: string, password: string) => {
    const res = await api<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    persist(res.user, res.token);
    return res.user;
  }, []);

  const signup = useCallback(async (email: string, password: string, name: string) => {
    const res = await api<AuthResponse>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    });
    persist(res.user, res.token);
    return res.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }, []);

  return { token, user, ready, login, signup, logout };
}
