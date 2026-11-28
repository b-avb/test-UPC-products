'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  hasProductFieldErrors,
  mapApiErrorToFormErrors,
  toProductFormPayload,
  validateProductFormValues,
} from '@/lib/products/product-form.validator';
import {
  createProduct,
  fetchCategories,
  fetchSubCategoriesByCategory,
  updateProduct,
} from '@/lib/products/products.api';
import {
  Category,
  Product,
  ProductFieldErrors,
  ProductFormField,
  ProductFormPayload,
  ProductFormValues,
  SubCategory,
} from '@/lib/products/products.types';
import { setFlashMessage } from '@/lib/ui/flash-message';

function buildInitialFormValues(initialProduct?: Product): ProductFormValues {
  if (!initialProduct) {
    return {
      upcCode: '',
      upcDescription: '',
      categoryCode: '',
      subCategoryCode: '',
    };
  }

  return {
    upcCode: initialProduct.upcCode,
    upcDescription: initialProduct.upcDescription ?? '',
    categoryCode: initialProduct.categoryCode,
    subCategoryCode: initialProduct.subCategoryCode,
  };
}

async function persistProduct(
  mode: 'create' | 'edit',
  initialProduct: Product | undefined,
  payload: ProductFormPayload,
): Promise<void> {
  if (mode === 'edit' && initialProduct) {
    await updateProduct(initialProduct.id, payload);
    setFlashMessage('Producto actualizado correctamente.');
    return;
  }

  await createProduct(payload);
  setFlashMessage('Producto creado correctamente.');
}

export interface UseProductFormState {
  values: ProductFormValues;
  categories: Category[];
  subCategories: SubCategory[];
  isLoadingCategories: boolean;
  isLoadingSubCategories: boolean;
  fieldErrors: ProductFieldErrors;
  generalError: string | null;
  isSubmitting: boolean;
  handleFieldChange: (field: ProductFormField, value: string) => void;
  handleCategoryChange: (nextCategoryCode: string) => Promise<void>;
  handleSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
}

export function useProductForm(
  mode: 'create' | 'edit',
  initialProduct?: Product,
): UseProductFormState {
  const router = useRouter();
  const latestSubCategoryRequestId = useRef(0);

  const [values, setValues] = useState<ProductFormValues>(() =>
    buildInitialFormValues(initialProduct),
  );
  const [categories, setCategories] = useState<Category[]>([]);
  const [subCategories, setSubCategories] = useState<SubCategory[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [isLoadingSubCategories, setIsLoadingSubCategories] = useState(() =>
    Boolean(initialProduct?.categoryCode),
  );
  const [fieldErrors, setFieldErrors] = useState<ProductFieldErrors>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadInitialCatalogLists(): Promise<void> {
      try {
        const fetchedCategories = await fetchCategories(controller.signal);
        setCategories(fetchedCategories);

        if (!initialProduct?.categoryCode) {
          return;
        }

        const initialSubs = await fetchSubCategoriesByCategory(
          initialProduct.categoryCode,
          controller.signal,
        );
        setSubCategories(initialSubs);
      } catch {
        if (!controller.signal.aborted) {
          setGeneralError(
            'No fue posible cargar las listas de categorías y subcategorías.',
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingCategories(false);
          setIsLoadingSubCategories(false);
        }
      }
    }

    void loadInitialCatalogLists();

    return () => {
      controller.abort();
      if (mode === 'create') {
        setValues(buildInitialFormValues());
        setSubCategories([]);
        setFieldErrors({});
        setGeneralError(null);
      }
    };
  }, [initialProduct?.categoryCode, mode]);

  function handleFieldChange(field: ProductFormField, value: string): void {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    setGeneralError(null);
  }

  async function handleCategoryChange(nextCategoryCode: string): Promise<void> {
    latestSubCategoryRequestId.current += 1;
    const requestId = latestSubCategoryRequestId.current;

    setValues((prev) => ({
      ...prev,
      categoryCode: nextCategoryCode,
      subCategoryCode: '',
    }));
    setFieldErrors((prev) => ({
      ...prev,
      categoryCode: undefined,
      subCategoryCode: undefined,
    }));
    setGeneralError(null);
    setSubCategories([]);

    if (nextCategoryCode.length === 0) {
      setIsLoadingSubCategories(false);
      return;
    }

    setIsLoadingSubCategories(true);
    try {
      const items = await fetchSubCategoriesByCategory(nextCategoryCode);
      if (latestSubCategoryRequestId.current === requestId) {
        setSubCategories(items);
      }
    } catch {
      if (latestSubCategoryRequestId.current === requestId) {
        setGeneralError(
          'No se pudieron cargar las subcategorías de la categoría seleccionada.',
        );
      }
    } finally {
      if (latestSubCategoryRequestId.current === requestId) {
        setIsLoadingSubCategories(false);
      }
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setGeneralError(null);

    const validationErrors = validateProductFormValues(values);
    if (hasProductFieldErrors(validationErrors)) {
      setFieldErrors(validationErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const payload = toProductFormPayload(values);
      await persistProduct(mode, initialProduct, payload);
      router.push('/products');
    } catch (error: unknown) {
      const mapped = mapApiErrorToFormErrors(error);
      setFieldErrors(mapped.fieldErrors);
      setGeneralError(mapped.generalError);
    } finally {
      setIsSubmitting(false);
    }
  }

  return {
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
  };
}

