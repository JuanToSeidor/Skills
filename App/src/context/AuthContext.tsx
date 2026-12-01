'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { strapiApi, User } from '@/lib/api';
import { getWorkspaceSlug, loginPath, rememberWorkspace } from '@/lib/tenant';

interface AuthContextType {
  isLoggedIn: boolean;
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  syncExp: (exp: number) => void;
  reloadUser: () => Promise<void>;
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
          
          // Verify token is still valid and load fresh user profile
          try {
            const freshUser = await strapiApi.getCurrentUser(savedToken);
            setUser(freshUser);
            localStorage.setItem('strapiUser', JSON.stringify(freshUser));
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
      
      // Fetch the full user profile (with populated workspace details)
      const userProfile = await strapiApi.getCurrentUser(response.jwt);
      
      // Signing in from a workspace's address (/w/<slug>) only admits its members.
      const currentWorkspace = getWorkspaceSlug();
      const userWorkspaceSlug = userProfile.workspace?.slug ?? null;
      if (currentWorkspace && userWorkspaceSlug !== currentWorkspace) {
        throw new Error(`Este usuario no pertenece al workspace de '${currentWorkspace}'`);
      }
      // Logout and expired sessions return to the user's workspace login.
      rememberWorkspace(userWorkspaceSlug);

      setToken(response.jwt);
      setUser(userProfile);
      setIsLoggedIn(true);
      
      // Save to localStorage
      localStorage.setItem('strapiToken', response.jwt);
      localStorage.setItem('strapiUser', JSON.stringify(userProfile));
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
    window.location.href = loginPath();
  };

  // XP is computed by the server; this only mirrors the value it returned.
  const syncExp = (exp: number) => {
    setUser((prev) => {
      if (!prev || prev.Exp === exp) return prev;
      const updatedUser = { ...prev, Exp: exp };
      localStorage.setItem('strapiUser', JSON.stringify(updatedUser));
      return updatedUser;
    });
  };

  const reloadUser = async () => {
    if (!token) return;
    try {
      const freshUser = await strapiApi.getCurrentUser(token);
      setUser(freshUser);
      localStorage.setItem('strapiUser', JSON.stringify(freshUser));
    } catch (err) {
      console.error('Failed to reload user profile:', err);
    }
  };

  return (
    <AuthContext.Provider value={{ isLoggedIn, user, token, login, logout, syncExp, reloadUser, isLoading, error }}>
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
