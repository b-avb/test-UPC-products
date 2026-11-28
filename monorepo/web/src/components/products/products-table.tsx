'use client';

import Link from 'next/link';
import { formatUtcDateTime } from '@/lib/products/date-formatter';
import { Product } from '@/lib/products/products.types';

export interface ProductsTableProps {
  products: ReadonlyArray<Product>;
  isAdmin: boolean;
  onRequestDelete: (product: Product) => void;
}

function renderDescription(description: string | null) {
  if (!description) {
    return <span className="italic text-slate-400">Sin descripción</span>;
  }

  return (
    <span title={description} className="text-slate-900">
      {description}
    </span>
  );
}

export function ProductsTable({
  products,
  isAdmin,
  onRequestDelete,
}: ProductsTableProps) {
  if (products.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <p className="text-sm text-slate-500">
          No hay productos registrados en el catálogo.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
            <tr>
              <th scope="col" className="px-3.5 py-3">
                Descripción
              </th>
              <th scope="col" className="whitespace-nowrap px-3 py-3">
                Código UPC
              </th>
              <th scope="col" className="whitespace-nowrap px-3 py-3">
                Categoría
              </th>
              <th scope="col" className="whitespace-nowrap px-3 py-3">
                Subcategoría
              </th>
              <th scope="col" className="whitespace-nowrap px-3 py-3">
                Fecha de alta (UTC)
              </th>
              <th scope="col" className="whitespace-nowrap px-3 py-3">
                Fecha de modificación (UTC)
              </th>
              <th
                scope="col"
                className="whitespace-nowrap px-3.5 py-3 text-right"
              >
                Acciones
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 bg-white">
            {products.map((product) => (
              <tr
                key={product.id}
                className="transition hover:bg-slate-50/80"
              >
                <td className="max-w-[240px] truncate px-3.5 py-2.5 font-medium xl:max-w-[360px]">
                  {renderDescription(product.upcDescription)}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs text-slate-800">
                  {product.upcCode}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5">
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                    {product.categoryCode}
                  </span>
                </td>
                <td className="whitespace-nowrap px-3 py-2.5">
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                    {product.subCategoryCode}
                  </span>
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs text-slate-600">
                  {formatUtcDateTime(product.dateAdded)}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs text-slate-600">
                  {formatUtcDateTime(product.updatedDate)}
                </td>
                <td className="whitespace-nowrap px-3.5 py-2.5 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <Link
                      href={`/products/${product.id}`}
                      className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                    >
                      Detalle
                    </Link>

                    {isAdmin && (
                      <>
                        <Link
                          href={`/products/${product.id}/edit`}
                          className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-800 transition hover:bg-slate-100"
                        >
                          Editar
                        </Link>
                        <button
                          type="button"
                          onClick={() => onRequestDelete(product)}
                          className="rounded-md border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 transition hover:bg-red-50"
                        >
                          Eliminar
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
