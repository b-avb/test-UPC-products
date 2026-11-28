import { ProductResponse, ProductWithSubCategory } from './products.types';

export function formatIsoUtcWithoutMillis(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

export function toProductResponse(
  product: ProductWithSubCategory,
): ProductResponse {
  return {
    id: product.id,
    upcDescription: product.upcDescription,
    upcCode: product.upcCode,
    categoryCode: product.subCategory.categoryCode,
    subCategoryCode: product.subCategoryCode,
    dateAdded: formatIsoUtcWithoutMillis(product.dateAdded),
    updatedDate: formatIsoUtcWithoutMillis(product.updatedDate),
    addedBy: product.addedBy,
    modifiedBy: product.modifiedBy,
  };
}

