import { HTTP_STATUS } from '../api/api.constants';
import { ApiClientError } from '../api/api.types';
import { PRODUCT_DESCRIPTION_MAX_LENGTH } from './products.constants';
import {
  ProductFieldErrors,
  ProductFormErrorState,
  ProductFormField,
  ProductFormPayload,
  ProductFormValues,
} from './products.types';
import { validateUpcCodeClient } from './upc-validator';

export function validateProductFormValues(
  values: ProductFormValues,
): ProductFieldErrors {
  const errors: ProductFieldErrors = {};

  const upcError = validateUpcCodeClient(values.upcCode);
  if (upcError) {
    errors.upcCode = upcError;
  }

  if (values.upcDescription.trim().length > PRODUCT_DESCRIPTION_MAX_LENGTH) {
    errors.upcDescription = `La descripción no puede superar ${PRODUCT_DESCRIPTION_MAX_LENGTH} caracteres.`;
  }

  if (values.categoryCode.trim().length === 0) {
    errors.categoryCode = 'Selecciona una categoría.';
  }

  if (values.subCategoryCode.trim().length === 0) {
    errors.subCategoryCode = 'Selecciona una subcategoría.';
  }

  return errors;
}

export function hasProductFieldErrors(errors: ProductFieldErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function toProductFormPayload(
  values: ProductFormValues,
): ProductFormPayload {
  const trimmedDescription = values.upcDescription.trim();

  return {
    upcCode: values.upcCode.trim(),
    upcDescription: trimmedDescription.length > 0 ? trimmedDescription : null,
    categoryCode: values.categoryCode.trim().toUpperCase(),
    subCategoryCode: values.subCategoryCode.trim().toUpperCase(),
  };
}

function detectTargetField(rawMessage: string): ProductFormField | null {
  const lower = rawMessage.toLowerCase();

  if (lower.includes('upccode') || lower.includes('upc-a')) {
    return 'upcCode';
  }

  if (lower.includes('upcdescription')) {
    return 'upcDescription';
  }

  if (lower.includes('subcategory')) {
    return 'subCategoryCode';
  }

  if (lower.includes('category')) {
    return 'categoryCode';
  }

  return null;
}

function translateUpcFieldMessage(lower: string): string {
  if (lower.includes('check digit')) {
    return 'El código UPC tiene un dígito verificador UPC-A inválido.';
  }

  if (lower.includes('12')) {
    return 'El código UPC debe tener exactamente 12 dígitos numéricos.';
  }

  return 'El código UPC es obligatorio y debe ser válido.';
}

function translateSubCategoryFieldMessage(lower: string): string {
  if (lower.includes('belong')) {
    return 'La subcategoría seleccionada no pertenece a la categoría indicada.';
  }

  return 'Selecciona una subcategoría válida.';
}

function translateFieldMessage(
  field: ProductFormField,
  rawMessage: string,
): string {
  const lower = rawMessage.toLowerCase();

  if (field === 'upcCode') {
    return translateUpcFieldMessage(lower);
  }

  if (field === 'upcDescription') {
    return `La descripción no puede superar ${PRODUCT_DESCRIPTION_MAX_LENGTH} caracteres.`;
  }

  if (field === 'subCategoryCode') {
    return translateSubCategoryFieldMessage(lower);
  }

  if (lower.includes('does not exist')) {
    return 'La categoría seleccionada no existe.';
  }

  return 'Selecciona una categoría válida.';
}

export function mapApiErrorToFormErrors(
  error: unknown,
): ProductFormErrorState {
  if (!(error instanceof ApiClientError)) {
    return {
      fieldErrors: {},
      generalError: 'No fue posible guardar el producto. Inténtalo de nuevo.',
    };
  }

  if (error.status === HTTP_STATUS.CONFLICT) {
    return {
      fieldErrors: {
        upcCode: 'Este código UPC ya existe en otro producto.',
      },
      generalError: 'No se pudo guardar: el código UPC ya existe.',
    };
  }

  if (error.status !== HTTP_STATUS.BAD_REQUEST) {
    return {
      fieldErrors: {},
      generalError: error.message,
    };
  }

  const fieldErrors: ProductFieldErrors = {};
  const unmatchedMessages: string[] = [];

  for (const message of error.messages) {
    const field = detectTargetField(message);
    if (!field) {
      unmatchedMessages.push(message);
      continue;
    }

    if (!fieldErrors[field]) {
      fieldErrors[field] = translateFieldMessage(field, message);
    }
  }

  const generalError =
    unmatchedMessages.length > 0 ? unmatchedMessages.join(' ') : null;

  return { fieldErrors, generalError };
}
