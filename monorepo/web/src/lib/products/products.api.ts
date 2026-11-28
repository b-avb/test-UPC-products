import { apiClient } from '../api/api-client';
import {
  Category,
  Product,
  ProductFormPayload,
  SubCategory,
} from './products.types';

export function fetchProducts(signal?: AbortSignal): Promise<Product[]> {
  return apiClient.get<Product[]>('/products', { signal });
}

export function fetchProductById(
  id: number,
  signal?: AbortSignal,
): Promise<Product> {
  return apiClient.get<Product>(`/products/${id}`, { signal });
}

export function createProduct(payload: ProductFormPayload): Promise<Product> {
  return apiClient.post<Product>('/products', payload);
}

export function updateProduct(
  id: number,
  payload: ProductFormPayload,
): Promise<Product> {
  return apiClient.put<Product>(`/products/${id}`, payload);
}

export function deleteProduct(id: number): Promise<void> {
  return apiClient.delete(`/products/${id}`);
}

export function fetchCategories(signal?: AbortSignal): Promise<Category[]> {
  return apiClient.get<Category[]>('/categories', { signal });
}

export function fetchSubCategoriesByCategory(
  categoryCode: string,
  signal?: AbortSignal,
): Promise<SubCategory[]> {
  return apiClient.get<SubCategory[]>(
    `/categories/${encodeURIComponent(categoryCode)}/subcategories`,
    { signal },
  );
}

