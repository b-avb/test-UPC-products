'use client';

import { Product } from '@/lib/products/products.types';

export interface ConfirmDeleteModalProps {
  product: Product | null;
  isDeleting: boolean;
  errorMessage: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDeleteModal({
  product,
  isDeleting,
  errorMessage,
  onConfirm,
  onCancel,
}: ConfirmDeleteModalProps) {
  if (!product) {
    return null;
  }

  const label = product.upcDescription ?? 'Sin descripción';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
        <h2
          id="delete-modal-title"
          className="text-lg font-semibold text-slate-900"
        >
          Confirmar eliminación
        </h2>

        <p className="mt-2 text-sm text-slate-600">
          ¿Estás seguro de que deseas eliminar este producto? Esta acción no se
          puede deshacer.
        </p>

        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
          <p className="font-medium text-slate-900">{label}</p>
          <p className="mt-0.5 font-mono text-xs text-slate-600">
            UPC: {product.upcCode}
          </p>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {errorMessage}
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={isDeleting}
            onClick={onCancel}
            className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-60"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={onConfirm}
            className="rounded-md bg-red-600 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isDeleting ? 'Eliminando...' : 'Eliminar producto'}
          </button>
        </div>
      </div>
    </div>
  );
}

