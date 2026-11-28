'use client';

import Link from 'next/link';
import { Suspense, use, useEffect, useState } from 'react';
import { AdminRoute } from '@/components/auth/admin-route';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { AppHeader } from '@/components/layout/app-header';
import { ProductForm } from '@/components/products/product-form';
import { HTTP_STATUS } from '@/lib/api/api.constants';
import { ApiClientError } from '@/lib/api/api.types';
import { fetchProductById } from '@/lib/products/products.api';
import { Product } from '@/lib/products/products.types';

function parsePositiveId(rawId: string): number | null {
  const parsed = Number(rawId);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null;
  }
  return parsed;
}

function resolveEditLoadError(error: unknown): string {
  if (error instanceof ApiClientError && error.status === HTTP_STATUS.NOT_FOUND) {
    return 'El producto que intentas editar no existe.';
  }

  if (error instanceof ApiClientError) {
    return error.message;
  }

  return 'No fue posible cargar el producto para edición.';
}

function EditProductContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = use(params);
  const productId = parsePositiveId(rawId);

  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(() => productId !== null);
  const [errorMessage, setErrorMessage] = useState<string | null>(() =>
    productId === null ? 'El identificador del producto no es válido.' : null,
  );

  useEffect(() => {
    if (productId === null) {
      return;
    }

    const validProductId = productId;
    const controller = new AbortController();

    async function loadProductForEdit(): Promise<void> {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const fetched = await fetchProductById(
          validProductId,
          controller.signal,
        );
        setProduct(fetched);
      } catch (error: unknown) {
        if (!controller.signal.aborted) {
          setErrorMessage(resolveEditLoadError(error));
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadProductForEdit();

    return () => {
      controller.abort();
    };
  }, [productId]);

  return (
    <div className="min-h-screen bg-slate-50">
      <AppHeader />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        {isLoading && (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <p className="text-sm text-slate-500">Cargando producto...</p>
          </div>
        )}

        {!isLoading && errorMessage && (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <p className="text-sm font-medium text-red-600">{errorMessage}</p>
            <Link
              href="/products"
              className="mt-4 inline-flex rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Volver al listado
            </Link>
          </div>
        )}

        {!isLoading && !errorMessage && product && (
          <ProductForm
            key={`${product.id}-${product.updatedDate}`}
            mode="edit"
            initialProduct={product}
          />
        )}
      </main>
    </div>
  );
}

export default function EditProductPage({
  params,
}: PageProps<'/products/[id]/edit'>) {
  return (
    <ProtectedRoute>
      <AdminRoute>
        <Suspense
          fallback={
            <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
              <p className="text-sm text-slate-500">Cargando formulario...</p>
            </div>
          }
        >
          <EditProductContent params={params} />
        </Suspense>
      </AdminRoute>
    </ProtectedRoute>
  );
}

