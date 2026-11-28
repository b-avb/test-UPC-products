'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { AppHeader } from '@/components/layout/app-header';
import { ConfirmDeleteModal } from '@/components/products/confirm-delete-modal';
import { ProductsTable } from '@/components/products/products-table';
import { useAuth } from '@/context/auth-context';
import { ApiClientError } from '@/lib/api/api.types';
import { deleteProduct, fetchProducts } from '@/lib/products/products.api';
import { Product } from '@/lib/products/products.types';
import {
  clearFlashMessage,
  setFlashMessage,
  useFlashMessage,
} from '@/lib/ui/flash-message';

function resolveErrorText(error: unknown, fallback: string): string {
  if (error instanceof ApiClientError) {
    return error.message;
  }
  return fallback;
}

function ProductsListView() {
  const { isAdmin } = useAuth();
  const flashMessage = useFlashMessage();

  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProducts(): Promise<void> {
      setIsLoading(true);
      setLoadError(null);

      try {
        const items = await fetchProducts(controller.signal);
        setProducts(items);
      } catch (error: unknown) {
        if (!controller.signal.aborted) {
          setLoadError(
            resolveErrorText(
              error,
              'No fue posible cargar el listado de productos.',
            ),
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadProducts();

    return () => {
      controller.abort();
    };
  }, []);

  function handleRequestDelete(product: Product): void {
    setDeleteError(null);
    setProductToDelete(product);
  }

  function handleCancelDelete(): void {
    if (isDeleting) {
      return;
    }
    setDeleteError(null);
    setProductToDelete(null);
  }

  async function handleConfirmDelete(): Promise<void> {
    if (!productToDelete) {
      return;
    }

    setIsDeleting(true);
    setDeleteError(null);

    try {
      await deleteProduct(productToDelete.id);
      const deletedId = productToDelete.id;
      setProducts((prev) => prev.filter((item) => item.id !== deletedId));
      setProductToDelete(null);
      setFlashMessage('Producto eliminado correctamente.');
    } catch (error: unknown) {
      setDeleteError(
        resolveErrorText(error, 'No fue posible eliminar el producto.'),
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <AppHeader />

      <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Productos
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {isAdmin
                ? 'Consulta, registra, edita o elimina productos del catálogo UPC.'
                : 'Consulta los registros del catálogo UPC.'}
            </p>
          </div>

          {isAdmin && (
            <Link
              href="/products/new"
              onClick={() => clearFlashMessage()}
              className="inline-flex items-center justify-center rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
            >
              Nuevo producto
            </Link>
          )}
        </div>

        {flashMessage && (
          <div
            role="status"
            className="mt-5 flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          >
            <span>{flashMessage}</span>
            <button
              type="button"
              onClick={() => clearFlashMessage()}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-900"
            >
              Cerrar
            </button>
          </div>
        )}

        <section className="mt-6">
          {isLoading && (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm">
              <p className="text-sm text-slate-500">Cargando productos...</p>
            </div>
          )}

          {!isLoading && loadError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700"
            >
              {loadError}
            </div>
          )}

          {!isLoading && !loadError && (
            <ProductsTable
              products={products}
              isAdmin={isAdmin}
              onRequestDelete={handleRequestDelete}
            />
          )}
        </section>
      </main>

      <ConfirmDeleteModal
        product={productToDelete}
        isDeleting={isDeleting}
        errorMessage={deleteError}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={handleCancelDelete}
      />
    </div>
  );
}

export default function ProductsPage() {
  return (
    <ProtectedRoute>
      <ProductsListView />
    </ProtectedRoute>
  );
}
