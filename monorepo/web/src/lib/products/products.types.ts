export interface Category {
  code: string;
}

export interface SubCategory {
  code: string;
  categoryCode: string;
}

export interface Product {
  id: number;
  upcDescription: string | null;
  upcCode: string;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: string;
  updatedDate: string;
  addedBy: string;
  modifiedBy: string;
}

export interface ProductFormValues {
  upcCode: string;
  upcDescription: string;
  categoryCode: string;
  subCategoryCode: string;
}

export interface ProductFormPayload {
  upcCode: string;
  upcDescription: string | null;
  categoryCode: string;
  subCategoryCode: string;
}

export type ProductFormField = keyof ProductFormValues;

export type ProductFieldErrors = Partial<Record<ProductFormField, string>>;

export interface ProductFormErrorState {
  fieldErrors: ProductFieldErrors;
  generalError: string | null;
}

