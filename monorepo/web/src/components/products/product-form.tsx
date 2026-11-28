'use client';

import Link from 'next/link';
import {
  PRODUCT_DESCRIPTION_MAX_LENGTH,
  UPC_EXACT_LENGTH,
} from '@/lib/products/products.constants';
import { Product } from '@/lib/products/products.types';
import { useProductForm } from './use-product-form';

export interface ProductFormProps {
  mode: 'create' | 'edit';
  initialProduct?: Product;
}

function resolveSubCategoryPlaceholder(
  categoryCode: string,
  isLoadingSubCategories: boolean,
): string {
  if (isLoadingSubCategories) {
    return 'Cargando subcategorías...';
  }

  if (categoryCode.length === 0) {
    return 'Primero elige una categoría';
  }

  return 'Selecciona una subcategoría';
}

export function ProductForm({ mode, initialProduct }: ProductFormProps) {
  const {
    values,
    categories,
    subCategories,
    isLoadingCategories,
    isLoadingSubCategories,
    fieldErrors,
    generalError,
    isSubmitting,
    handleFieldChange,
    handleCategoryChange,
    handleSubmit,
  } = useProductForm(mode, initialProduct);

  const title = mode === 'create' ? 'Nuevo producto' : 'Editar producto';
  const submitLabel =
    mode === 'create' ? 'Crear producto' : 'Guardar cambios';

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">
          Los campos marcados con * son obligatorios. Las fechas y usuarios de
          auditoría se registran automáticamente en el servidor.
        </p>
      </div>

      <form
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
        className="mt-6 space-y-5"
      >
        {generalError && (
          <div
            role="alert"
            className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            {generalError}
          </div>
        )}

        <div>
          <label
            htmlFor="upcCode"
            className="block text-sm font-medium text-slate-700"
          >
            Código UPC *
          </label>
          <input
            id="upcCode"
            name="upcCode"
            type="text"
            inputMode="numeric"
            maxLength={UPC_EXACT_LENGTH}
            value={values.upcCode}
            onChange={(event) =>
              handleFieldChange('upcCode', event.target.value)
            }
            placeholder="Ej. 010433218194"
            className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
          />
          {fieldErrors.upcCode && (
            <p className="mt-1 text-xs font-medium text-red-600">
              {fieldErrors.upcCode}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="upcDescription"
            className="block text-sm font-medium text-slate-700"
          >
            Descripción
          </label>
          <input
            id="upcDescription"
            name="upcDescription"
            type="text"
            maxLength={PRODUCT_DESCRIPTION_MAX_LENGTH}
            value={values.upcDescription}
            onChange={(event) =>
              handleFieldChange('upcDescription', event.target.value)
            }
            placeholder="Descripción opcional del producto"
            className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
          />
          {fieldErrors.upcDescription && (
            <p className="mt-1 text-xs font-medium text-red-600">
              {fieldErrors.upcDescription}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="categoryCode"
              className="block text-sm font-medium text-slate-700"
            >
              Categoría *
            </label>
            <select
              id="categoryCode"
              name="categoryCode"
              disabled={isLoadingCategories}
              value={values.categoryCode}
              onChange={(event) =>
                void handleCategoryChange(event.target.value)
              }
              className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-100"
            >
              <option value="">
                {isLoadingCategories
                  ? 'Cargando categorías...'
                  : 'Selecciona una categoría'}
              </option>
              {categories.map((category) => (
                <option key={category.code} value={category.code}>
                  {category.code}
                </option>
              ))}
            </select>
            {fieldErrors.categoryCode && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {fieldErrors.categoryCode}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="subCategoryCode"
              className="block text-sm font-medium text-slate-700"
            >
              Subcategoría *
            </label>
            <select
              id="subCategoryCode"
              name="subCategoryCode"
              disabled={
                values.categoryCode.length === 0 || isLoadingSubCategories
              }
              value={values.subCategoryCode}
              onChange={(event) =>
                handleFieldChange('subCategoryCode', event.target.value)
              }
              className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-100"
            >
              <option value="">
                {resolveSubCategoryPlaceholder(
                  values.categoryCode,
                  isLoadingSubCategories,
                )}
              </option>
              {subCategories.map((subCategory) => (
                <option key={subCategory.code} value={subCategory.code}>
                  {subCategory.code}
                </option>
              ))}
            </select>
            {fieldErrors.subCategoryCode && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {fieldErrors.subCategoryCode}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-5">
          <Link
            href="/products"
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Guardando...' : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
