'use client';

import Link from 'next/link';
import { formatUtcDateTime } from '@/lib/products/date-formatter';
import { Product } from '@/lib/products/products.types';

export interface ProductDetailCardProps {
  product: Product;
  isAdmin: boolean;
}

interface DetailFieldProps {
  label: string;
  value: string;
  monospace?: boolean;
}

function DetailField({ label, value, monospace = false }: DetailFieldProps) {
  const valueStyle = monospace
    ? 'font-mono text-sm text-slate-900'
    : 'text-sm text-slate-900';

  return (
    <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-4">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </dt>
      <dd className={`mt-1 break-words font-medium ${valueStyle}`}>{value}</dd>
    </div>
  );
}

export function ProductDetailCard({
  product,
  isAdmin,
}: ProductDetailCardProps) {
  const descriptionText = product.upcDescription ?? 'Sin descripción';

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Producto #{product.id}
          </p>
          <h1 className="mt-1 text-xl font-semibold text-slate-900">
            {descriptionText}
          </h1>
          <p className="mt-1 font-mono text-sm text-slate-600">
            UPC: {product.upcCode}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/products"
            className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            Volver al listado
          </Link>

          {isAdmin && (
            <Link
              href={`/products/${product.id}/edit`}
              className="rounded-md bg-slate-900 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
            >
              Editar producto
            </Link>
          )}
        </div>
      </div>

      <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <DetailField label="ID interno" value={String(product.id)} monospace />
        <DetailField label="Código UPC" value={product.upcCode} monospace />
        <DetailField label="Descripción" value={descriptionText} />
        <DetailField label="Categoría" value={product.categoryCode} monospace />
        <DetailField
          label="Subcategoría"
          value={product.subCategoryCode}
          monospace
        />
        <DetailField
          label="Fecha de alta (UTC)"
          value={formatUtcDateTime(product.dateAdded)}
          monospace
        />
        <DetailField label="Registrado por" value={product.addedBy} />
        <DetailField
          label="Fecha de modificación (UTC)"
          value={formatUtcDateTime(product.updatedDate)}
          monospace
        />
        <DetailField label="Modificado por" value={product.modifiedBy} />
      </dl>
    </div>
  );
}

