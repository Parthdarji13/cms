/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { jwtDecode } from 'jwt-decode';
import { setToken, removeToken, getToken } from '../lib/auth';
import api from '../lib/api';

export interface User {
  id: string;
  name: string;
  email: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (token: string, userData: User) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const login = useCallback((token: string, userData: User) => {
    setToken(token);
    setUser(userData);
    router.push('/dashboard');
  }, [router]);

  const logout = useCallback(() => {
    removeToken();
    setUser(null);
    router.push('/auth');
  }, [router]);

  useEffect(() => {
    const initAuth = async () => {
      const token = getToken();
      if (token) {
        try {
          const decoded: any = jwtDecode(token);
          if (decoded.exp && decoded.exp * 1000 > Date.now()) {
            // Instant load from token payload
            setUser({
              id: decoded.userId || decoded.id,
              name: decoded.name || 'User',
              email: decoded.email || ''
            });

            // Fetch authoritative profile from server
            try {
              const response = await api.get('/auth/me');
              if (response.data?.user) {
                setUser(response.data.user);
              } else {
                removeToken();
                setUser(null);
              }
            } catch (err) {
              // Clear token if server verification fails or server is unreachable
              removeToken();
              setUser(null);
            }
          } else {
            removeToken();
            setUser(null);
          }
        } catch (error) {
          removeToken();
          setUser(null);
        }
      }
      setLoading(false);
    };

    initAuth();

    // Listen to global unauth events from Axios interceptor
    const handleUnauthorized = () => {
      logout();
    };
    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, [logout]);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
