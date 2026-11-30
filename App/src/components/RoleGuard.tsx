'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { hasRole, type RoleType } from '@/lib/roles';

interface RoleGuardProps {
  allow: readonly RoleType[];
  children: React.ReactNode;
}

/**
 * Renders its children only for users with one of the allowed roles and
 * sends everyone else back to the campus home.
 *
 * This only hides UI: every admin action must also be authorized by the backend.
 */
export function RoleGuard({ allow, children }: RoleGuardProps) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const allowed = hasRole(user, allow);

  useEffect(() => {
    if (!isLoading && !allowed) {
      router.replace('/campus');
    }
  }, [isLoading, allowed, router]);

  if (isLoading || !allowed) {
    return null;
  }

  return <>{children}</>;
}
