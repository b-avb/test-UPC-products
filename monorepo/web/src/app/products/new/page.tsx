'use client';

import { AdminRoute } from '@/components/auth/admin-route';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { AppHeader } from '@/components/layout/app-header';
import { ProductForm } from '@/components/products/product-form';

export default function NewProductPage() {
  return (
    <ProtectedRoute>
      <AdminRoute>
        <div className="min-h-screen bg-slate-50">
          <AppHeader />
          <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
            <ProductForm mode="create" />
          </main>
        </div>
      </AdminRoute>
    </ProtectedRoute>
  );
}

