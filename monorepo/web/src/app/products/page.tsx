'use client';

import { ProtectedRoute } from '@/components/auth/protected-route';
import { AppHeader } from '@/components/layout/app-header';
import { useAuth } from '@/context/auth-context';

function ProductsContent() {
  const { isAdmin } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50">
      <AppHeader />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Productos
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {isAdmin
                ? 'Consulta y administra los registros del catálogo UPC.'
                : 'Consulta los registros del catálogo UPC (modo lectura).'}
            </p>
          </div>

          {isAdmin && (
            <div>
              <span className="inline-flex items-center rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600">
                Permisos de edición habilitados
              </span>
            </div>
          )}
        </div>

        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-600">
            Sesión iniciada correctamente. El listado y gestión de productos se
            mostrarán en esta vista.
          </p>
        </section>
      </main>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <ProtectedRoute>
      <ProductsContent />
    </ProtectedRoute>
  );
}

