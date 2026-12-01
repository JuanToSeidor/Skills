'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { ForcePasswordChange } from '@/components/ForcePasswordChange';
import { WorkspaceTheme } from '@/components/WorkspaceTheme';
import { loginPath } from '@/lib/tenant';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isLoggedIn, isLoading, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isLoggedIn) {
      router.push(loginPath());
    }
  }, [isLoggedIn, isLoading, router]);

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-info-main"></div>
      </div>
    );
  }

  // Only render children if logged in
  if (!isLoggedIn) {
    return null;
  }

  // The workspace colors apply to every campus page, including the password change.
  const theme = <WorkspaceTheme colors={user?.workspace} />;

  // Signed in with a temporary password from the workspace admin: choose a new one first.
  if (user?.mustChangePassword) {
    return (
      <>
        {theme}
        <ForcePasswordChange />
      </>
    );
  }

  return (
    <>
      {theme}
      {children}
    </>
  );
}
