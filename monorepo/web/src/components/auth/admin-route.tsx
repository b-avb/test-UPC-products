'use client';

import { useRouter } from 'next/navigation';
import { ReactNode, useEffect } from 'react';
import { useAuth } from '@/context/auth-context';
import { UserRole } from '@/lib/api/api.types';

export function AdminRoute({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { isHydrated, user } = useAuth();

  useEffect(() => {
    if (!isHydrated || !user) {
      return;
    }

    if (user.role !== UserRole.Admin) {
      router.replace('/products');
    }
  }, [isHydrated, user, router]);

  if (!isHydrated || !user || user.role !== UserRole.Admin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <p className="text-sm text-slate-500">Verificando permisos...</p>
      </div>
    );
  }

  return <>{children}</>;
}

