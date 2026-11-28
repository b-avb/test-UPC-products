'use client';

import { useAuth } from '@/context/auth-context';
import { UserRole } from '@/lib/api/api.types';

function formatRoleLabel(role: UserRole): string {
  if (role === 'admin') {
    return 'Administrador';
  }
  return 'Gestor';
}

export function AppHeader() {
  const { user, logout } = useAuth();

  if (!user) {
    return null;
  }

  const badgeStyle =
    user.role === 'admin'
      ? 'bg-slate-900 text-white'
      : 'bg-slate-200 text-slate-700';

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="text-base font-semibold tracking-tight text-slate-900">
            Catálogo UPC
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 sm:flex">
            <span className="text-sm text-slate-600">{user.email}</span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${badgeStyle}`}
            >
              {formatRoleLabel(user.role)}
            </span>
          </div>

          <button
            type="button"
            onClick={logout}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-400"
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    </header>
  );
}

