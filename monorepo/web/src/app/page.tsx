'use client';

  import { useRouter } from 'next/navigation';
  import { useEffect } from 'react';
  import { useAuth } from '@/context/auth-context';

  export default function HomePage() {
    const router = useRouter();
    const { isHydrated, isAuthenticated } = useAuth();

    useEffect(() => {
      if (!isHydrated) {
        return;
      }

      if (isAuthenticated) {
        router.replace('/products');
        return;
      }

      router.replace('/login');
    }, [isHydrated, isAuthenticated, router]);

    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
          <p className="text-sm text-slate-500">Cargando...</p>
        </div>
        );
}
