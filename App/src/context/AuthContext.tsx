'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { strapiApi } from '@/lib/api';

interface User {
  id: number;
  username: string;
  email: string;
  provider?: string;
  confirmed?: boolean;
  blocked?: boolean;
  Exp?: number;
}

interface AuthContextType {
  isLoggedIn: boolean;
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  updateExp: (amount: number) => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Initialize auth from localStorage
  useEffect(() => {
    const initAuth = async () => {
      try {
        const savedToken = localStorage.getItem('strapiToken');
        const savedUser = localStorage.getItem('strapiUser');
        
        if (savedToken && savedUser) {
          setToken(savedToken);
          setUser(JSON.parse(savedUser));
          setIsLoggedIn(true);
          
          // Verify token is still valid
          try {
            await strapiApi.getCurrentUser(savedToken);
          } catch (err) {
            // Token is invalid, clear it
            localStorage.removeItem('strapiToken');
            localStorage.removeItem('strapiUser');
            setToken(null);
            setUser(null);
            setIsLoggedIn(false);
          }
        }
      } catch (err) {
        console.error('Failed to initialize auth:', err);
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await strapiApi.login(email, password);
      
      setToken(response.jwt);
      setUser(response.user);
      setIsLoggedIn(true);
      
      // Save to localStorage
      localStorage.setItem('strapiToken', response.jwt);
      localStorage.setItem('strapiUser', JSON.stringify(response.user));
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Login failed';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setIsLoggedIn(false);
    setUser(null);
    setToken(null);
    setError(null);
    localStorage.removeItem('strapiToken');
    localStorage.removeItem('strapiUser');
    window.location.href = '/';
  };

  const updateExp = async (amount: number) => {
    if (!token || !user) return;
    try {
      const result = await strapiApi.addExp(token, amount);
      if (result.success) {
        const updatedUser = { ...user, Exp: result.exp };
        setUser(updatedUser);
        localStorage.setItem('strapiUser', JSON.stringify(updatedUser));
      }
    } catch (err) {
      console.error('Failed to update experience points in backend:', err);
      // Fallback: update user exp in local state/storage if backend fails
      const currentExp = user.Exp || 0;
      const updatedUser = { ...user, Exp: currentExp + amount };
      setUser(updatedUser);
      localStorage.setItem('strapiUser', JSON.stringify(updatedUser));
    }
  };

  return (
    <AuthContext.Provider value={{ isLoggedIn, user, token, login, logout, updateExp, isLoading, error }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
