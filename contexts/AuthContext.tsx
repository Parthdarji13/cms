"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { jwtDecode } from 'jwt-decode';
import { setToken, removeToken, getToken } from '../lib/auth';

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

  useEffect(() => {
    // Check initial auth state from localStorage
    const token = getToken();
    if (token) {
      try {
        const decoded: any = jwtDecode(token);
        // We only have userId in the token, but we could fetch full user info here
        // For MVP, we pass the userData when logging in, but on refresh, we only have token
        // A complete app would have an explicit /auth/me endpoint. Let's just mock the user 
        // using the decoded user id to keep session alive.
        if (decoded.exp * 1000 > Date.now()) {
            setUser({ id: decoded.userId, name: 'User', email: '' });
        } else {
            removeToken();
        }
      } catch (error) {
        removeToken();
      }
    }
    setLoading(false);

    // Listen to global unauth events from Axios interceptor
    const handleUnauthorized = () => {
      logout();
    };
    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, []);

  const login = (token: string, userData: User) => {
    setToken(token);
    setUser(userData);
    router.push('/dashboard');
  };

  const logout = () => {
    removeToken();
    setUser(null);
    router.push('/auth');
  };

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
